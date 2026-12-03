<?php

namespace Tests\Feature\Periode;

use App\Enums\StatusPeriode;
use App\Enums\StatusVersiInstrumen;
use App\Enums\UserRole;
use App\Models\AspekEPSS;
use App\Models\DomainEPSS;
use App\Models\IndikatorEPSS;
use App\Models\Opd;
use App\Models\PeriodeEvaluasi;
use App\Models\RencanaKegiatan;
use App\Models\User;
use App\Models\VersiInstrumenEPSS;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SalinKegiatanPeriodeTest extends TestCase
{
    use RefreshDatabase;

    private function user(UserRole $role): User
    {
        return User::factory()->create([
            'role' => $role,
            'status_aktif' => true,
            'must_change_password' => false,
            'password_changed_at' => now(),
        ]);
    }

    // Versi instrumen dengan indikator berkode yang diberikan; mengembalikan [versi, kode => indikator]
    private function versi(array $kode): array
    {
        $versi = VersiInstrumenEPSS::create([
            'nama' => 'Instrumen',
            'versi' => 'UJI-' . Str::uuid(),
            'berlaku_mulai' => '2025-01-01',
            'berlaku_sampai' => null,
            'status' => StatusVersiInstrumen::ACTIVE,
        ]);
        $domain = DomainEPSS::create(['versi_instrumen_id' => $versi->id, 'kode' => '1', 'nama' => 'D', 'bobot' => '10.0000']);
        $aspek = AspekEPSS::create(['domain_id' => $domain->id, 'kode' => '101', 'nama' => 'A', 'bobot' => '10.0000']);

        $indikator = [];
        foreach ($kode as $k) {
            $indikator[$k] = IndikatorEPSS::create(['aspek_id' => $aspek->id, 'kode' => $k, 'nama' => "I $k", 'deskripsi' => '-', 'bobot' => '1.0000']);
        }

        return [$versi, $indikator];
    }

    public function test_kegiatan_disalin_dengan_tanggal_digeser_dan_indikator_dipetakan_lewat_kode(): void
    {
        $verifikator = $this->user(UserRole::VERIFIKATOR);
        $pic = $this->user(UserRole::OPERATOR);
        $opd = new Opd(['kode' => 'UJI-' . Str::uuid(), 'nama' => 'OPD']);
        $opd->status_aktif = true;
        $opd->save();

        [$versiLama, $indLama] = $this->versi(['10101', '10102']);
        [$versiBaru, $indBaru] = $this->versi(['10101']); // 10102 tidak ada lagi di versi baru

        $sumber = new PeriodeEvaluasi([
            'versi_instrumen_id' => $versiLama->id,
            'nama_periode' => 'Lama',
            'tahun_mulai' => 2024,
            'tahun_selesai' => 2025,
            'target_ips' => '3.00',
        ]);
        $sumber->status = StatusPeriode::TERKUNCI;
        $sumber->save();

        $lama = new RencanaKegiatan([
            'periode_id' => $sumber->id,
            'pic_user_id' => $pic->id,
            'opd_id' => $opd->id,
            'nama_kegiatan' => 'Rapat Koordinasi',
            'deskripsi' => 'Deskripsi lama',
            'tanggal_mulai_rencana' => '2024-02-29',
            'tanggal_selesai_rencana' => '2024-03-10',
        ]);
        $lama->created_by = $verifikator->id;
        $lama->save();
        foreach (['10101' => 3, '10102' => 2] as $k => $level) {
            $lama->indikatorMappings()->create(['indikator_id' => $indLama[$k]->id, 'level' => $level, 'created_by' => $verifikator->id]);
        }
        $output = $lama->outputDiharapkan()->create([
            'judul' => 'Notulen',
            'jenis' => 'Dokumen',
            'urutan' => 1,
            'contoh_nama' => 'contoh.pdf',
            'contoh_storage_key' => 'contoh/lama.pdf',
        ]);
        $output->indikator()->attach([$indLama['10101']->id, $indLama['10102']->id]);

        $response = $this->actingAs($verifikator, 'web')->postJson('/api/periode-evaluasi', [
            'versi_instrumen_id' => $versiBaru->id,
            'nama_periode' => 'Baru',
            'tahun_mulai' => 2026,
            'tahun_selesai' => 2027,
            'target_ips' => '3.50',
            'salin_kegiatan_dari' => $sumber->id,
        ])->assertCreated();

        $baru = RencanaKegiatan::where('periode_id', $response->json('data.id'))
            ->with(['indikatorMappings', 'outputDiharapkan.indikator'])
            ->sole();

        $this->assertSame('Rapat Koordinasi', $baru->nama_kegiatan);
        $this->assertSame('Deskripsi lama', $baru->deskripsi);
        $this->assertSame($pic->id, $baru->pic_user_id);
        $this->assertSame('2026-02-28', $baru->tanggal_mulai_rencana->toDateString());
        $this->assertSame('2026-03-10', $baru->tanggal_selesai_rencana->toDateString());
        $this->assertSame(2026, $baru->tahun_kegiatan);

        $this->assertSame(
            [$indBaru['10101']->id => 3],
            $baru->indikatorMappings->pluck('level', 'indikator_id')->all()
        );

        $outputBaru = $baru->outputDiharapkan->sole();
        $this->assertSame('Notulen', $outputBaru->judul);
        $this->assertNull($outputBaru->contoh_storage_key);
        $this->assertSame([$indBaru['10101']->id], $outputBaru->indikator->pluck('id')->all());

        // Sumber tidak berubah
        $this->assertSame(2, $lama->indikatorMappings()->count());
        $this->assertSame(1, RencanaKegiatan::where('periode_id', $sumber->id)->count());
    }

    public function test_tanpa_salin_periode_baru_kosong(): void
    {
        $verifikator = $this->user(UserRole::VERIFIKATOR);
        [$versi] = $this->versi([]);

        $response = $this->actingAs($verifikator, 'web')->postJson('/api/periode-evaluasi', [
            'versi_instrumen_id' => $versi->id,
            'nama_periode' => 'Baru',
            'tahun_mulai' => 2026,
            'tahun_selesai' => 2027,
            'target_ips' => '3.50',
        ])->assertCreated();

        $this->assertSame(0, RencanaKegiatan::where('periode_id', $response->json('data.id'))->count());
    }

    public function test_sumber_tidak_dikenal_ditolak(): void
    {
        $verifikator = $this->user(UserRole::VERIFIKATOR);
        [$versi] = $this->versi([]);

        $this->actingAs($verifikator, 'web')->postJson('/api/periode-evaluasi', [
            'versi_instrumen_id' => $versi->id,
            'nama_periode' => 'Baru',
            'tahun_mulai' => 2026,
            'tahun_selesai' => 2027,
            'target_ips' => '3.50',
            'salin_kegiatan_dari' => (string) Str::uuid(),
        ])->assertUnprocessable()->assertJsonValidationErrors('salin_kegiatan_dari');

        $this->assertDatabaseCount('periode_evaluasi', 0);
    }
}
