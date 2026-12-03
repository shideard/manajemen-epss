<?php

namespace App\Http\Controllers;

use App\Enums\StatusPeriode;
use App\Http\Resources\PeriodeEvaluasiResource;
use App\Models\PeriodeEvaluasi;
use App\Http\Requests\Periode\StorePeriodeEvaluasiRequest;
use App\Enums\StatusVersiInstrumen;
use App\Models\VersiInstrumenEPSS;
use App\Models\IndikatorEPSS;
use App\Models\RencanaKegiatan;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use App\Http\Requests\Periode\UpdatePeriodeEvaluasiRequest;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class PeriodeEvaluasiController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', PeriodeEvaluasi::class);

        $periode = PeriodeEvaluasi::query()
            ->whereIn('status', [
                StatusPeriode::AKTIF->value,
                StatusPeriode::TERKUNCI->value,
            ])
            ->orderByDesc('tahun_mulai')
            ->orderBy('id')
            ->paginate(6);

        return PeriodeEvaluasiResource::collection($periode);
    }

    public function store(StorePeriodeEvaluasiRequest $request): JsonResponse 
    {
        $validated = $request->validated();
        $sumberId = $validated['salin_kegiatan_dari'] ?? null;
        unset($validated['salin_kegiatan_dari']);
        $userId = $request->user()->id;

        $periode = DB::transaction(function () use (
            $validated,
            $sumberId,
            $userId
        ): PeriodeEvaluasi {
            $versi = VersiInstrumenEPSS::query()
                ->lockForUpdate()
                ->findOrFail($validated['versi_instrumen_id']);

            if ($versi->status === StatusVersiInstrumen::ARCHIVED) {
                $versi->status = StatusVersiInstrumen::ACTIVE;
                $versi->save();
            }

            $periode = new PeriodeEvaluasi($validated);
            $periode->status = StatusPeriode::DRAFT;
            $periode->save();

            if ($sumberId) {
                $this->salinKegiatan(PeriodeEvaluasi::findOrFail($sumberId), $periode, $userId);
            }

            return $periode;
        });

        return (new PeriodeEvaluasiResource($periode->refresh()))
            ->response()
        ->setStatusCode(201);
    }

    // Rencana kegiatan sumber jadi templat periode baru: tanggal digeser sebesar selisih tahun_mulai,
    // indikator dipetakan lewat kode ke versi instrumen periode baru (yang tidak ada di versi baru dilewati),
    // output disalin tanpa berkas contoh. Bukti, ajuan, dan berkas tidak ikut.
    private function salinKegiatan(PeriodeEvaluasi $sumber, PeriodeEvaluasi $tujuan, string $userId): void
    {
        $geserTahun = $tujuan->tahun_mulai - $sumber->tahun_mulai;

        // kode indikator => id indikator pada versi instrumen periode tujuan
        $indikatorTujuan = IndikatorEPSS::query()
            ->whereHas('aspek.domain', fn ($q) => $q->where('versi_instrumen_id', $tujuan->versi_instrumen_id))
            ->pluck('id', 'kode');

        $daftar = $sumber->rencanaKegiatan()
            ->with(['indikatorMappings.indikator:id,kode', 'outputDiharapkan.indikator:id,kode'])
            ->get();

        foreach ($daftar as $lama) {
            $baru = new RencanaKegiatan([
                ...$lama->only([
                    'pic_user_id',
                    'opd_id',
                    'nama_kegiatan',
                    'deskripsi',
                    'reminder_mulai_hari',
                    'reminder_selesai_hari',
                ]),
                'periode_id' => $tujuan->id,
                // NoOverflow: 29 Feb ke tahun bukan kabisat jadi 28 Feb, bukan 1 Mar
                'tanggal_mulai_rencana' => $lama->tanggal_mulai_rencana->addYearsNoOverflow($geserTahun),
                'tanggal_selesai_rencana' => $lama->tanggal_selesai_rencana->addYearsNoOverflow($geserTahun),
            ]);
            $baru->created_by = $userId;
            $baru->save();

            foreach ($lama->indikatorMappings as $map) {
                $indikatorId = $indikatorTujuan[$map->indikator?->kode] ?? null;
                if ($indikatorId) {
                    $baru->indikatorMappings()->create([
                        'indikator_id' => $indikatorId,
                        'level' => $map->level,
                        'created_by' => $userId,
                    ]);
                }
            }

            // ponytail: berkas contoh tidak disalin; kuncinya dipakai bersama dan ikut terhapus bila output sumber diganti. Salin objeknya di storage bila contoh perlu ikut.
            foreach ($lama->outputDiharapkan as $output) {
                $outputBaru = $baru->outputDiharapkan()->create($output->only(['judul', 'jenis', 'urutan']));
                $outputBaru->indikator()->attach(
                    $output->indikator->map(fn ($i) => $indikatorTujuan[$i->kode] ?? null)->filter()->unique()->values()
                );
            }
        }
    }

    public function managementIndex(): AnonymousResourceCollection
    {
        Gate::authorize('viewManagement', PeriodeEvaluasi::class);

        $periode = PeriodeEvaluasi::query()
            ->orderByDesc('tahun_mulai')
            ->orderByDesc('tahun_selesai')
            ->orderBy('id')
            ->paginate(7);

        return PeriodeEvaluasiResource::collection($periode);
    }

    public function show(PeriodeEvaluasi $periode): PeriodeEvaluasiResource 
    {
        Gate::authorize('view', $periode);

        $periode->load('versiInstrumen');

        return new PeriodeEvaluasiResource($periode);
    }

    public function destroy(PeriodeEvaluasi $periode)
    {
        Gate::authorize('delete', $periode);

        if ($periode->rencanaKegiatan()->exists()) {
            return response()->json([
                'message' => 'Periode tidak dapat dihapus karena masih memiliki rencana kegiatan.',
            ], 409);
        }

        $periode->delete();

        return response()->noContent();
    }

    public function update(UpdatePeriodeEvaluasiRequest $request, PeriodeEvaluasi $periode): PeriodeEvaluasiResource 
    {
        $validated = $request->validated();
        $stateSebelum = [];
        $stateSesudah = [];

        $updatedPeriode = DB::transaction(function () use (
            $periode,
            $validated,
            &$stateSebelum,
            &$stateSesudah,
        ): PeriodeEvaluasi {
            $lockedPeriode = PeriodeEvaluasi::query()
                ->lockForUpdate()
                ->findOrFail($periode->id);

            abort_if(
                $lockedPeriode->status === StatusPeriode::TERKUNCI,
                409,
                'Periode terkunci harus dibuka kembali sebelum diedit.'
            );

            $effective = array_replace([
                'tahun_mulai' => $lockedPeriode->tahun_mulai,
                'tahun_selesai' => $lockedPeriode->tahun_selesai,
            ], $validated);

            Validator::make($effective, [
                'tahun_selesai' => [
                    'gte:tahun_mulai',
                ],
            ])->validate();

            $stateSebelum = collect(array_keys($validated))
                ->mapWithKeys(fn (string $key) => [$key => $lockedPeriode->getAttribute($key)])
                ->all();
            $lockedPeriode->fill($validated);
            $lockedPeriode->save();
            $stateSesudah = collect(array_keys($validated))
                ->mapWithKeys(fn (string $key) => [$key => $lockedPeriode->getAttribute($key)])
                ->all();

            return $lockedPeriode;
        });

        $request->attributes->set('audit_context', [
            'before' => $stateSebelum,
            'after' => $stateSesudah,
        ]);

        return new PeriodeEvaluasiResource(
            $updatedPeriode->refresh()->load('versiInstrumen')
        );
    }
}
