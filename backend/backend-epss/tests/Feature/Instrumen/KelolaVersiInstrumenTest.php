<?php

namespace Tests\Feature\Instrumen;

use App\Enums\StatusPeriode;
use App\Enums\UserRole;
use App\Models\AjuanBukti;
use App\Models\IndikatorEPSS;
use App\Models\KriteriaLevel;
use App\Models\Opd;
use App\Models\PeriodeEvaluasi;
use App\Models\PersyaratanBukti;
use App\Models\RencanaKegiatan;
use App\Models\User;
use App\Models\VersiInstrumenEPSS;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class KelolaVersiInstrumenTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(UserRole $role): User
    {
        return User::factory()->create([
            'role' => $role,
            'status_aktif' => true,
            'must_change_password' => false,
            'password_changed_at' => now(),
        ]);
    }

    private function level(string $label): array
    {
        return array_map(fn ($n) => [
            'level' => $n,
            'kriteria' => "Kriteria $label level $n",
            'persyaratan' => ["Persyaratan $label L$n #1", "Persyaratan $label L$n #2"],
        ], [1, 2, 3, 4, 5]);
    }

    // Dua domain (60/40); domain 1 punya dua aspek (50/50), aspek 1 punya dua indikator (25/75)
    private function payload(array $ubah = []): array
    {
        return array_replace_recursive([
            'nama' => 'Instrumen EPSS 2027',
            'versi' => 'EPSS-2027',
            'berlaku_mulai' => '2027-01-01',
            'berlaku_sampai' => null,
            'domain' => [
                [
                    'kode' => '1', 'nama' => 'Domain Satu', 'bobot' => 60,
                    'aspek' => [
                        ['kode' => '1', 'nama' => 'Aspek 1.1', 'bobot' => 50, 'indikator' => [
                            ['kode' => '101', 'nama' => 'Indikator 101', 'bobot' => 25, 'level' => $this->level('101')],
                            ['kode' => '102', 'nama' => 'Indikator 102', 'bobot' => 75, 'level' => $this->level('102')],
                        ]],
                        ['kode' => '2', 'nama' => 'Aspek 1.2', 'bobot' => 50, 'indikator' => [
                            ['kode' => '103', 'nama' => 'Indikator 103', 'bobot' => 100, 'level' => $this->level('103')],
                        ]],
                    ],
                ],
                [
                    'kode' => '2', 'nama' => 'Domain Dua', 'bobot' => 40,
                    'aspek' => [
                        ['kode' => '1', 'nama' => 'Aspek 2.1', 'bobot' => 100, 'indikator' => [
                            ['kode' => '201', 'nama' => 'Indikator 201', 'bobot' => 100, 'level' => $this->level('201')],
                        ]],
                    ],
                ],
            ],
        ], $ubah);
    }

    public function test_super_admin_can_import_a_new_instrument_version(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);

        $response = $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload());

        $response->assertCreated()
            ->assertJsonPath('data.versi', 'EPSS-2027')
            ->assertJsonPath('data.status', 'ACTIVE');

        $versi = VersiInstrumenEPSS::where('versi', 'EPSS-2027')->firstOrFail();
        $this->assertSame(2, $versi->domains()->count());

        // Bobot global indikator = domain × aspek × indikator / 10000
        $indikator = IndikatorEPSS::where('kode', '102')->firstOrFail();
        $this->assertEqualsWithDelta(22.5, (float) $indikator->bobot, 0.0001);
        $this->assertEqualsWithDelta(100, (float) IndikatorEPSS::sum('bobot'), 0.0001);

        $level = $indikator->kriteriaLevels()->where('level', 3)->firstOrFail();
        $this->assertSame('Terstandarisasi', $level->nama_level);
        $this->assertSame(2, $level->persyaratanBukti()->count());
        $this->assertSame(20, KriteriaLevel::count());

        // Detail mengembalikan bobot lokal seperti saat diimpor
        $this->actingAs($admin, 'web')->getJson("/api/versi-instrumen/{$versi->id}")
            ->assertOk()
            ->assertJsonPath('data.domain.0.aspek.0.indikator.1.kode', '102')
            ->assertJsonPath('data.domain.0.aspek.0.indikator.1.bobot', 75)
            ->assertJsonPath('data.domain.0.aspek.0.bobot', 50)
            ->assertJsonPath('data.domain.0.aspek.0.indikator.1.level.2.persyaratan.1', 'Persyaratan 102 L3 #2');

        $this->actingAs($admin, 'web')->getJson('/api/versi-instrumen')
            ->assertOk()
            ->assertJsonPath('data.0.jumlah_indikator', 4)
            ->assertJsonPath('data.0.jumlah_domain', 2)
            ->assertJsonPath('data.0.jumlah_periode', 0);
    }

    public function test_other_roles_cannot_manage_instrument_versions(): void
    {
        foreach ([UserRole::VERIFIKATOR, UserRole::OPERATOR] as $role) {
            $user = $this->createUser($role);
            $this->app['auth']->forgetGuards();

            $this->actingAs($user, 'web')->getJson('/api/versi-instrumen')->assertForbidden();
            $this->actingAs($user, 'web')->postJson('/api/versi-instrumen', $this->payload())->assertForbidden();
        }

        $this->assertSame(0, VersiInstrumenEPSS::count());
    }

    public function test_import_rejects_weights_that_do_not_sum_to_100(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);

        $payload = $this->payload();
        $payload['domain'][0]['aspek'][0]['indikator'][1]['bobot'] = 70;

        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['domain.0.aspek.0.indikator']);

        $this->assertSame(0, VersiInstrumenEPSS::count());
    }

    public function test_import_rejects_duplicate_indicator_codes_and_incomplete_levels(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);

        $payload = $this->payload();
        $payload['domain'][1]['aspek'][0]['indikator'][0]['kode'] = '101';
        $payload['domain'][0]['aspek'][1]['indikator'][0]['level'][4]['level'] = 4;

        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['domain.1.aspek.0.indikator.0.kode', 'domain.0.aspek.1.indikator.0.level']);
    }

    public function test_import_rejects_a_duplicate_version_code(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);
        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload())->assertCreated();

        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['versi']);
    }

    public function test_super_admin_can_update_version_metadata(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);
        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload())->assertCreated();
        $versi = VersiInstrumenEPSS::firstOrFail();

        $this->actingAs($admin, 'web')->patchJson("/api/versi-instrumen/{$versi->id}", ['status' => 'ARCHIVED', 'nama' => 'Instrumen Lama'])
            ->assertOk()
            ->assertJsonPath('data.status', 'ARCHIVED')
            ->assertJsonPath('data.nama', 'Instrumen Lama');

        $this->actingAs($admin, 'web')->patchJson("/api/versi-instrumen/{$versi->id}", ['berlaku_sampai' => '2026-12-31'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['berlaku_sampai']);
    }

    private function editIndikator(array $levelUbah = []): array
    {
        $level = $this->level('101');
        foreach ($levelUbah as $i => $isi) {
            $level[$i] = [...$level[$i], ...$isi];
        }

        return ['nama' => 'Indikator 101 (revisi)', 'deskripsi' => 'Penjelasan baru', 'level' => $level];
    }

    public function test_super_admin_can_edit_indicator_content(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);
        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload())->assertCreated();
        $versi = VersiInstrumenEPSS::firstOrFail();
        $indikator = IndikatorEPSS::where('kode', '101')->firstOrFail();

        $this->actingAs($admin, 'web')
            ->putJson("/api/versi-instrumen/{$versi->id}/indikator/{$indikator->id}", $this->editIndikator([
                2 => ['kriteria' => 'Kriteria baru L3', 'persyaratan' => ['Satu-satunya persyaratan']],
            ]))
            ->assertOk()
            ->assertJsonPath('data.nama', 'Indikator 101 (revisi)')
            ->assertJsonPath('data.level.2.kriteria', 'Kriteria baru L3')
            ->assertJsonCount(1, 'data.level.2.persyaratan');

        $level3 = $indikator->kriteriaLevels()->where('level', 3)->firstOrFail();
        $this->assertSame(['Satu-satunya persyaratan'], $level3->persyaratanBukti()->orderBy('urutan')->pluck('deskripsi')->all());
        $this->assertEqualsWithDelta(7.5, (float) $indikator->fresh()->bobot, 0.0001);
    }

    public function test_indicator_must_belong_to_the_version(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);
        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload())->assertCreated();
        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload(['versi' => 'EPSS-2028']))->assertCreated();

        $versiLain = VersiInstrumenEPSS::where('versi', 'EPSS-2028')->firstOrFail();
        $indikator = IndikatorEPSS::whereHas('aspek.domain', fn ($q) => $q->where('versi_instrumen_id', '!=', $versiLain->id))
            ->where('kode', '101')->firstOrFail();

        $this->actingAs($admin, 'web')
            ->putJson("/api/versi-instrumen/{$versiLain->id}/indikator/{$indikator->id}", $this->editIndikator())
            ->assertNotFound();
    }

    public function test_requirement_count_is_locked_once_the_indicator_has_submissions(): void
    {
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);
        $this->actingAs($admin, 'web')->postJson('/api/versi-instrumen', $this->payload())->assertCreated();
        $versi = VersiInstrumenEPSS::firstOrFail();
        $indikator = IndikatorEPSS::where('kode', '101')->firstOrFail();

        $verifikator = $this->createUser(UserRole::VERIFIKATOR);
        $pic = $this->createUser(UserRole::OPERATOR);
        $periode = new PeriodeEvaluasi([
            'versi_instrumen_id' => $versi->id,
            'nama_periode' => 'Periode Pengujian',
            'tahun_mulai' => today()->year,
            'tahun_selesai' => today()->year + 1,
        ]);
        $periode->status = StatusPeriode::AKTIF;
        $periode->save();
        $opd = new Opd(['kode' => 'UJI-'.Str::uuid(), 'nama' => 'OPD Pengujian']);
        $opd->status_aktif = true;
        $opd->save();
        $kegiatan = RencanaKegiatan::forceCreate([
            'periode_id' => $periode->id,
            'created_by' => $verifikator->id,
            'pic_user_id' => $pic->id,
            'opd_id' => $opd->id,
            'nama_kegiatan' => 'Kegiatan Pengujian',
            'tahun_kegiatan' => today()->year,
            'tanggal_mulai_rencana' => today()->toDateString(),
            'tanggal_selesai_rencana' => today()->addDays(10)->toDateString(),
        ]);
        AjuanBukti::forceCreate([
            'kegiatan_id' => $kegiatan->id,
            'indikator_id' => $indikator->id,
            'status' => 'DRAFT',
            'checklist' => ['3' => [true, false]],
        ]);

        $url = "/api/versi-instrumen/{$versi->id}/indikator/{$indikator->id}";

        $this->actingAs($admin, 'web')
            ->putJson($url, $this->editIndikator([2 => ['persyaratan' => ['Hanya satu']]]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['level.2.persyaratan']);

        // Teks tetap boleh diubah selama jumlahnya sama
        $this->actingAs($admin, 'web')
            ->putJson($url, $this->editIndikator([2 => ['persyaratan' => ['Teks baru #1', 'Teks baru #2']]]))
            ->assertOk();

        $this->assertSame(2, PersyaratanBukti::query()
            ->whereHas('kriteriaLevel', fn ($q) => $q->where('indikator_id', $indikator->id)->where('level', 3))
            ->where('deskripsi', 'like', 'Teks baru%')
            ->count());

        $this->actingAs($admin, 'web')->getJson("/api/versi-instrumen/{$versi->id}")
            ->assertJsonPath('data.jumlah_periode', 1)
            ->assertJsonPath('data.domain.0.aspek.0.indikator.0.punya_ajuan', true)
            ->assertJsonPath('data.domain.0.aspek.0.indikator.1.punya_ajuan', false);
    }
}
