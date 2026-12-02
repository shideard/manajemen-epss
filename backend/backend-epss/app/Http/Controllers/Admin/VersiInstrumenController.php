<?php

namespace App\Http\Controllers\Admin;

use App\Enums\StatusVersiInstrumen;
use App\Http\Controllers\Controller;
use App\Http\Requests\Instrumen\StoreVersiInstrumenRequest;
use App\Http\Requests\Instrumen\UpdateIndikatorInstrumenRequest;
use App\Http\Requests\Instrumen\UpdateVersiInstrumenRequest;
use App\Models\AjuanBukti;
use App\Models\AspekEPSS;
use App\Models\DomainEPSS;
use App\Models\IndikatorEPSS;
use App\Models\KriteriaLevel;
use App\Models\PeriodeEvaluasi;
use App\Models\PersyaratanBukti;
use App\Models\VersiInstrumenEPSS;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

// Pengelolaan versi instrumen EPSS oleh Super Admin Bidang: daftar, impor versi baru, dan sunting isinya
class VersiInstrumenController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('viewAny', VersiInstrumenEPSS::class);

        $versi = VersiInstrumenEPSS::query()
            ->withCount('domains')
            ->orderByDesc('berlaku_mulai')
            ->orderBy('versi')
            ->get();

        $jumlahIndikator = IndikatorEPSS::query()
            ->join('aspek_epss', 'aspek_epss.id', '=', 'indikator_epss.aspek_id')
            ->join('domain_epss', 'domain_epss.id', '=', 'aspek_epss.domain_id')
            ->groupBy('domain_epss.versi_instrumen_id')
            ->selectRaw('domain_epss.versi_instrumen_id AS versi_id, COUNT(*) AS jumlah')
            ->pluck('jumlah', 'versi_id');

        $jumlahPeriode = PeriodeEvaluasi::query()
            ->groupBy('versi_instrumen_id')
            ->selectRaw('versi_instrumen_id, COUNT(*) AS jumlah')
            ->pluck('jumlah', 'versi_instrumen_id');

        return response()->json([
            'data' => $versi->map(fn (VersiInstrumenEPSS $v) => [
                ...$this->ringkasan($v),
                'jumlah_domain' => $v->domains_count,
                'jumlah_indikator' => (int) ($jumlahIndikator[$v->id] ?? 0),
                'jumlah_periode' => (int) ($jumlahPeriode[$v->id] ?? 0),
            ]),
        ]);
    }

    public function show(VersiInstrumenEPSS $versiInstrumen): JsonResponse
    {
        Gate::authorize('view', $versiInstrumen);

        $versiInstrumen->load([
            'domains' => fn ($q) => $q->orderByRaw('CAST(kode AS INTEGER)'),
            'domains.aspek' => fn ($q) => $q->orderByRaw('CAST(kode AS INTEGER)'),
            'domains.aspek.indikator' => fn ($q) => $q->orderByRaw('CAST(kode AS INTEGER)'),
            'domains.aspek.indikator.kriteriaLevels' => fn ($q) => $q->orderBy('level'),
            'domains.aspek.indikator.kriteriaLevels.persyaratanBukti' => fn ($q) => $q->orderBy('urutan'),
        ]);

        $indikatorDenganAjuan = AjuanBukti::query()
            ->whereIn('indikator_id', $versiInstrumen->domains->flatMap->aspek->flatMap->indikator->pluck('id'))
            ->distinct()
            ->pluck('indikator_id')
            ->flip();

        // Bobot tersimpan bersifat global (% terhadap total); bobot lokal (% terhadap induk) dihitung balik untuk ditampilkan
        $lokal = fn ($bobot, $induk) => (float) $induk > 0 ? round((float) $bobot / (float) $induk * 100, 4) : 0.0;

        return response()->json([
            'data' => [
                ...$this->ringkasan($versiInstrumen),
                'jumlah_periode' => PeriodeEvaluasi::query()->where('versi_instrumen_id', $versiInstrumen->id)->count(),
                'domain' => $versiInstrumen->domains->map(fn (DomainEPSS $d) => [
                    'id' => $d->id,
                    'kode' => $d->kode,
                    'nama' => $d->nama,
                    'bobot' => (float) $d->bobot,
                    'aspek' => $d->aspek->map(fn (AspekEPSS $a) => [
                        'id' => $a->id,
                        'kode' => $a->kode,
                        'nama' => $a->nama,
                        'bobot' => $lokal($a->bobot, $d->bobot),
                        'indikator' => $a->indikator->map(fn (IndikatorEPSS $i) => [
                            ...$this->indikator($i),
                            'bobot' => $lokal($i->bobot, $a->bobot),
                            'bobot_global' => (float) $i->bobot,
                            'punya_ajuan' => isset($indikatorDenganAjuan[$i->id]),
                        ])->values(),
                    ])->values(),
                ])->values(),
            ],
        ]);
    }

    public function store(StoreVersiInstrumenRequest $request): JsonResponse
    {
        $data = $request->validated();

        $versi = DB::transaction(function () use ($data): VersiInstrumenEPSS {
            $versi = VersiInstrumenEPSS::create([
                'nama' => $data['nama'],
                'versi' => $data['versi'],
                'berlaku_mulai' => $data['berlaku_mulai'],
                'berlaku_sampai' => $data['berlaku_sampai'] ?? null,
                'status' => $data['status'] ?? StatusVersiInstrumen::ACTIVE->value,
            ]);

            // Versi baru selalu kosong, jadi semua baris disisipkan massal (beberapa query, bukan ratusan)
            $now = now();
            $baris = ['domain_epss' => [], 'aspek_epss' => [], 'indikator_epss' => [], 'kriteria_level' => [], 'persyaratan_bukti' => []];
            $tambah = function (string $tabel, array $isi) use (&$baris, $now): string {
                $id = (string) Str::uuid7();
                $baris[$tabel][] = ['id' => $id, ...$isi, 'created_at' => $now, 'updated_at' => $now];

                return $id;
            };

            foreach ($data['domain'] as $itemDomain) {
                $bobotDomain = (float) $itemDomain['bobot'];
                $domainId = $tambah('domain_epss', [
                    'versi_instrumen_id' => $versi->id,
                    'kode' => $this->kode($itemDomain['kode']),
                    'nama' => $itemDomain['nama'],
                    'bobot' => round($bobotDomain, 4),
                ]);

                foreach ($itemDomain['aspek'] as $itemAspek) {
                    // Sama seperti seeder instrumen: aspek & indikator menyimpan bobot global
                    $bobotAspek = $bobotDomain * (float) $itemAspek['bobot'] / 100;
                    $aspekId = $tambah('aspek_epss', [
                        'domain_id' => $domainId,
                        'kode' => $this->kode($itemAspek['kode']),
                        'nama' => $itemAspek['nama'],
                        'bobot' => round($bobotAspek, 4),
                    ]);

                    foreach ($itemAspek['indikator'] as $itemIndikator) {
                        $indikatorId = $tambah('indikator_epss', [
                            'aspek_id' => $aspekId,
                            'kode' => $this->kode($itemIndikator['kode']),
                            'nama' => $itemIndikator['nama'],
                            'deskripsi' => $itemIndikator['deskripsi'] ?? null,
                            'bobot' => round($bobotAspek * (float) $itemIndikator['bobot'] / 100, 4),
                        ]);

                        foreach ($itemIndikator['level'] as $itemLevel) {
                            $nomor = (int) $itemLevel['level'];
                            $levelId = $tambah('kriteria_level', [
                                'indikator_id' => $indikatorId,
                                'level' => $nomor,
                                'nama_level' => KriteriaLevel::NAMA_LEVEL[$nomor],
                                'deskripsi' => $itemLevel['kriteria'],
                            ]);
                            foreach (array_values($itemLevel['persyaratan']) as $index => $deskripsi) {
                                $tambah('persyaratan_bukti', [
                                    'kriteria_level_id' => $levelId,
                                    'urutan' => $index + 1,
                                    'deskripsi' => $deskripsi,
                                ]);
                            }
                        }
                    }
                }
            }

            // Urutan tabel mengikuti foreign key; dipotong supaya jumlah parameter per query tetap aman
            foreach ($baris as $tabel => $isi) {
                foreach (array_chunk($isi, 500) as $potongan) {
                    DB::table($tabel)->insert($potongan);
                }
            }

            return $versi;
        });

        return response()->json(['data' => $this->ringkasan($versi->fresh())], 201);
    }

    public function update(UpdateVersiInstrumenRequest $request, VersiInstrumenEPSS $versiInstrumen): JsonResponse
    {
        $versiInstrumen->update($request->validated());

        return response()->json(['data' => $this->ringkasan($versiInstrumen->fresh())]);
    }

    public function updateIndikator(
        UpdateIndikatorInstrumenRequest $request,
        VersiInstrumenEPSS $versiInstrumen,
        IndikatorEPSS $indikator,
    ): JsonResponse {
        $indikator->loadMissing('aspek.domain');
        abort_unless($indikator->aspek->domain->versi_instrumen_id === $versiInstrumen->id, 404);

        $data = $request->validated();

        // Centang ajuan bukti disimpan per urutan persyaratan, jadi jumlahnya terkunci begitu ada ajuan
        if (AjuanBukti::query()->where('indikator_id', $indikator->id)->exists()) {
            $jumlahLama = $indikator->kriteriaLevels()->withCount('persyaratanBukti')->pluck('persyaratan_bukti_count', 'level');
            $pesan = [];
            foreach ($data['level'] as $i => $level) {
                if (count($level['persyaratan']) !== (int) ($jumlahLama[$level['level']] ?? 0)) {
                    $pesan["level.$i.persyaratan"] = "Indikator ini sudah memiliki ajuan bukti, jadi jumlah persyaratan Level {$level['level']} harus tetap ".((int) ($jumlahLama[$level['level']] ?? 0)).'. Teksnya tetap bisa diubah.';
                }
            }
            if ($pesan) {
                throw ValidationException::withMessages($pesan);
            }
        }

        DB::transaction(function () use ($indikator, $data): void {
            $indikator->update([
                'nama' => $data['nama'],
                'deskripsi' => $data['deskripsi'] ?? null,
            ]);
            $this->simpanLevel($indikator, $data['level']);
        });

        $indikator->load(['kriteriaLevels' => fn ($q) => $q->orderBy('level'), 'kriteriaLevels.persyaratanBukti' => fn ($q) => $q->orderBy('urutan')]);

        return response()->json(['data' => $this->indikator($indikator)]);
    }

    // Buat/perbarui kriteria tiap level dan persyaratan buktinya (urutan = posisi dalam daftar)
    private function simpanLevel(IndikatorEPSS $indikator, array $daftarLevel): void
    {
        foreach ($daftarLevel as $itemLevel) {
            $nomor = (int) $itemLevel['level'];
            $level = KriteriaLevel::updateOrCreate(
                ['indikator_id' => $indikator->id, 'level' => $nomor],
                ['nama_level' => KriteriaLevel::NAMA_LEVEL[$nomor], 'deskripsi' => $itemLevel['kriteria']],
            );

            $persyaratan = array_values($itemLevel['persyaratan']);
            foreach ($persyaratan as $index => $deskripsi) {
                PersyaratanBukti::updateOrCreate(
                    ['kriteria_level_id' => $level->id, 'urutan' => $index + 1],
                    ['deskripsi' => $deskripsi],
                );
            }
            PersyaratanBukti::query()
                ->where('kriteria_level_id', $level->id)
                ->where('urutan', '>', count($persyaratan))
                ->delete();
        }
    }

    // "007" dan "7" dianggap kode yang sama; disimpan tanpa nol di depan
    private function kode(string $kode): string
    {
        return (string) (int) $kode;
    }

    private function ringkasan(VersiInstrumenEPSS $v): array
    {
        return [
            'id' => $v->id,
            'nama' => $v->nama,
            'versi' => $v->versi,
            'status' => $v->status->value,
            'berlaku_mulai' => $v->berlaku_mulai->toDateString(),
            'berlaku_sampai' => $v->berlaku_sampai?->toDateString(),
            'created_at' => $v->created_at?->toISOString(),
        ];
    }

    private function indikator(IndikatorEPSS $i): array
    {
        return [
            'id' => $i->id,
            'kode' => $i->kode,
            'nama' => $i->nama,
            'deskripsi' => $i->deskripsi,
            'level' => $i->kriteriaLevels->map(fn (KriteriaLevel $l) => [
                'level' => $l->level,
                'nama' => $l->nama_level,
                'kriteria' => $l->deskripsi,
                'persyaratan' => $l->persyaratanBukti->pluck('deskripsi')->values(),
            ])->values(),
        ];
    }
}
