<?php

namespace App\Http\Controllers;

use App\Enums\StatusMetadata;
use App\Enums\UserRole;
use App\Http\Requests\Metadata\PutuskanMetadataKegiatanRequest;
use App\Http\Requests\Metadata\StoreMetadataKegiatanRequest;
use App\Http\Resources\MetadataKegiatanResource;
use App\Models\MetadataKegiatan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/**
 * Penyimpanan formulir Metadata Statistik Sektoral di server (pengganti
 * localStorage). Satu pengajuan = satu `metadata_kegiatan` + baris MS-Var
 * (`metadata_variabel`) dan MS-Ind (`metadata_indikator`) yang diganti penuh
 * pada tiap simpan.
 */
class MetadataKegiatanController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', MetadataKegiatan::class);

        $query = MetadataKegiatan::query()
            ->with(['variabel', 'indikator', 'pembuat:id,name', 'verifikator:id,name'])
            ->orderBy('created_at', 'desc');

        // Operator hanya melihat miliknya; admin & verifikator melihat semua.
        if ($request->user()->role === UserRole::OPERATOR) {
            $query->where('created_by', $request->user()->id);
        }

        return MetadataKegiatanResource::collection($query->get());
    }

    public function show(MetadataKegiatan $metadataKegiatan): JsonResponse
    {
        Gate::authorize('view', $metadataKegiatan);

        $metadataKegiatan->load(['variabel', 'indikator', 'pembuat:id,name', 'verifikator:id,name']);

        return (new MetadataKegiatanResource($metadataKegiatan))->response();
    }

    public function store(StoreMetadataKegiatanRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // Status awal ditentukan server: simpan biasa tetap `Draft`, sedangkan
        // "Ajukan" langsung masuk antrean verifikator.
        $ajukan = $request->boolean('ajukan');

        // Nomor pengajuan dipakai sebagai identitas tampilan, jadi harus unik.
        // Bila kode itu sudah ada dan milik operator yang sama, permintaan
        // dianggap pembaruan (idempoten) supaya klik ganda tidak gagal.
        $ada = MetadataKegiatan::where('kode', $validated['kode'])->first();

        if ($ada !== null) {
            if ($ada->created_by !== $request->user()->id) {
                return response()->json([
                    'message' => 'Kode pengajuan sudah dipakai oleh operator lain.',
                ], 422);
            }

            return $this->update($request, $ada);
        }

        $metadata = DB::transaction(function () use ($request, $validated, $ajukan): MetadataKegiatan {
            $metadata = MetadataKegiatan::create([
                ...collect($validated)->except([
                    'variabel',
                    'indikator',
                    'status',
                    'ajukan',
                    'diajukan_pada',
                    'catatan_verifikator',
                    'diverifikasi_oleh',
                    'diverifikasi_pada',
                ])->all(),
                'created_by' => $request->user()->id,
                'kode_kegiatan' => $validated['indikator']['kodeKegiatan'] ?? null,
                'status' => $ajukan
                    ? StatusMetadata::SEDANG_DIPERIKSA->value
                    : StatusMetadata::DRAFT->value,
                'diajukan_pada' => $ajukan ? now() : null,
            ]);

            $this->gantiBaris($metadata, $validated);

            return $metadata;
        });

        $metadata->load(['variabel', 'indikator', 'pembuat:id,name', 'verifikator:id,name']);

        return (new MetadataKegiatanResource($metadata))
            ->response()
            ->setStatusCode(201);
    }

    public function update(
        StoreMetadataKegiatanRequest $request,
        MetadataKegiatan $metadataKegiatan
    ): JsonResponse {
        Gate::authorize('update', $metadataKegiatan);

        $validated = $request->validated();
        $ajukan = $request->boolean('ajukan');

        DB::transaction(function () use ($validated, $metadataKegiatan, $ajukan): void {
            $atribut = [
                ...collect($validated)->except([
                    'kode',
                    'variabel',
                    'indikator',
                    'status',
                    'ajukan',
                    'diajukan_pada',
                    'catatan_verifikator',
                    'diverifikasi_oleh',
                    'diverifikasi_pada',
                ])->all(),
                'kode_kegiatan' => $validated['indikator']['kodeKegiatan']
                    ?? $metadataKegiatan->kode_kegiatan,
            ];

            if ($ajukan && in_array($metadataKegiatan->status, [
                StatusMetadata::DRAFT->value,
                StatusMetadata::PERLU_PERBAIKAN->value,
            ], true)) {
                $atribut['status'] = StatusMetadata::SEDANG_DIPERIKSA->value;
                $atribut['diajukan_pada'] = now();
                $atribut['catatan_verifikator'] = null;
            }

            $metadataKegiatan->update($atribut);

            // Ganti penuh: baris lama dihapus lalu dibuat ulang agar urutan dan
            // isian selalu persis seperti di editor.
            $metadataKegiatan->variabel()->delete();
            $metadataKegiatan->indikator()->delete();
            $this->gantiBaris($metadataKegiatan, $validated);
        });

        $metadataKegiatan->load(['variabel', 'indikator', 'pembuat:id,name', 'verifikator:id,name']);

        return (new MetadataKegiatanResource($metadataKegiatan))->response();
    }

    public function destroy(MetadataKegiatan $metadataKegiatan): Response
    {
        Gate::authorize('delete', $metadataKegiatan);

        $metadataKegiatan->delete();

        return response()->noContent();
    }

    /**
     * Putusan verifikator atas pengajuan yang sedang diperiksa:
     * Diterima, Perlu perbaikan, atau Ditolak.
     */
    public function putuskan(
        PutuskanMetadataKegiatanRequest $request,
        MetadataKegiatan $metadataKegiatan
    ): JsonResponse {
        Gate::authorize('putuskan', $metadataKegiatan);

        $validated = $request->validated();
        $actorId = $request->user()->id;

        $metadata = DB::transaction(function () use (
            $metadataKegiatan,
            $validated,
            $actorId
        ): MetadataKegiatan {
            $metadata = MetadataKegiatan::query()
                ->lockForUpdate()
                ->findOrFail($metadataKegiatan->id);

            abort_if(
                $metadata->status !== StatusMetadata::SEDANG_DIPERIKSA->value,
                409,
                'Hanya pengajuan yang sedang diperiksa yang dapat diputuskan.'
            );

            $catatan = filled($validated['catatan'] ?? null)
                ? trim($validated['catatan'])
                : null;

            $metadata->status = $validated['keputusan'];
            $metadata->catatan_verifikator = $catatan;
            $metadata->diverifikasi_oleh = $actorId;
            $metadata->diverifikasi_pada = now();
            $metadata->save();

            return $metadata;
        });

        $metadata->load(['variabel', 'indikator', 'pembuat:id,name', 'verifikator:id,name']);

        return (new MetadataKegiatanResource($metadata))->response();
    }

    /**
     * Tulis ulang baris MS-Var & MS-Ind dari payload yang sudah divalidasi.
     *
     * @param  array<string, mixed>  $validated
     */
    private function gantiBaris(MetadataKegiatan $metadata, array $validated): void
    {
        foreach (array_values($validated['variabel']) as $urutan => $kolom) {
            $metadata->variabel()->create([
                'urutan' => $urutan,
                'kolom' => $kolom,
            ]);
        }

        foreach (array_values($validated['indikator']['baris'] ?? []) as $urutan => $baris) {
            $metadata->indikator()->create([
                'urutan' => $urutan,
                'baris' => $baris,
            ]);
        }
    }
}
