<?php

namespace Tests\Feature\Evidence;

use App\Enums\StatusAjuanBukti;
use App\Enums\StatusPeriode;
use App\Enums\StatusVersiInstrumen;
use App\Enums\UserRole;
use App\Models\AjuanBukti;
use App\Models\AuditLog;
use App\Models\AspekEPSS;
use App\Models\DokumenBukti;
use App\Models\DomainEPSS;
use App\Models\IndikatorEPSS;
use App\Models\KegiatanIndikator;
use App\Models\KriteriaLevel;
use App\Models\Opd;
use App\Models\PeriodeEvaluasi;
use App\Models\PersyaratanBukti;
use App\Models\RencanaKegiatan;
use App\Models\User;
use App\Models\VersiInstrumenEPSS;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class AjuanBuktiTest extends TestCase
{
    use RefreshDatabase;

    private const CHECKLIST = ['3' => [true, true]];

    private function createUser(UserRole $role): User
    {
        return User::factory()->create([
            'role' => $role,
            'status_aktif' => true,
            'must_change_password' => false,
            'password_changed_at' => now(),
        ]);
    }

    // Guard sanctum menyimpan user dari request sebelumnya; reset supaya ganti aktor dalam satu test berlaku
    private function sebagai(User $user, string $guard = 'web'): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, $guard);
    }

    private function createScenario(
        StatusPeriode $status = StatusPeriode::AKTIF,
        bool $denganDokumen = true
    ): array {
        $versi = VersiInstrumenEPSS::create([
            'nama' => 'Instrumen Pengujian',
            'versi' => 'UJI-' . Str::uuid(),
            'berlaku_mulai' => '2026-01-01',
            'berlaku_sampai' => null,
            'status' => StatusVersiInstrumen::ACTIVE,
        ]);

        $periode = new PeriodeEvaluasi([
            'versi_instrumen_id' => $versi->id,
            'nama_periode' => 'Periode Pengujian',
            'tahun_mulai' => today()->year,
            'tahun_selesai' => today()->year + 1,
        ]);
        $periode->status = $status;
        $periode->save();

        $domain = DomainEPSS::create([
            'versi_instrumen_id' => $versi->id,
            'kode' => '1',
            'nama' => 'Domain Pengujian',
            'bobot' => '20.0000',
        ]);
        $aspek = AspekEPSS::create([
            'domain_id' => $domain->id,
            'kode' => '101',
            'nama' => 'Aspek Pengujian',
            'bobot' => '50.0000',
        ]);
        $indikator = IndikatorEPSS::create([
            'aspek_id' => $aspek->id,
            'kode' => '1',
            'nama' => 'Indikator Pengujian',
            'deskripsi' => 'Indikator untuk pengujian ajuan bukti.',
            'bobot' => '50.0000',
        ]);

        // Level target (3) punya dua persyaratan bukti, sesuai self::CHECKLIST
        $kriteria = KriteriaLevel::create([
            'indikator_id' => $indikator->id,
            'level' => 3,
            'nama_level' => 'Level 3',
            'deskripsi' => 'Kriteria level pengujian.',
        ]);
        foreach ([1, 2] as $urutan) {
            PersyaratanBukti::create([
                'kriteria_level_id' => $kriteria->id,
                'urutan' => $urutan,
                'deskripsi' => "Persyaratan {$urutan}",
            ]);
        }

        $verifikator = $this->createUser(UserRole::VERIFIKATOR);
        $pic = $this->createUser(UserRole::OPERATOR);

        $opd = new Opd(['kode' => 'UJI-' . Str::uuid(), 'nama' => 'OPD Pengujian']);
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

        KegiatanIndikator::create([
            'kegiatan_id' => $kegiatan->id,
            'indikator_id' => $indikator->id,
            'level' => 3,
            'created_by' => $verifikator->id,
        ]);

        if ($denganDokumen) {
            // Pengajuan mensyaratkan berkas yang tertaut ke indikatornya
            $dokumen = DokumenBukti::forceCreate([
                'kegiatan_id' => $kegiatan->id,
                'uploaded_by' => $pic->id,
                'version_number' => 1,
                'is_current' => true,
                'evidence_date' => today()->toDateString(),
                'nama_file' => 'bukti.pdf',
                'storage_key' => 'bukti/' . $kegiatan->id . '/bukti.pdf',
                'mime_type' => 'application/pdf',
                'size_bytes' => 1024,
                'sha256_hash' => str_repeat('a', 64),
            ]);
            $dokumen->indikator()->attach($indikator->id);
        }

        return compact('periode', 'indikator', 'verifikator', 'pic', 'kegiatan');
    }

    private function updateUrl(array $s): string
    {
        return '/api/rencana-kegiatan/' . $s['kegiatan']->id . '/ajuan-bukti/' . $s['indikator']->id;
    }

    private function ajuanMenunggu(array $s): AjuanBukti
    {
        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertSuccessful();

        return AjuanBukti::firstOrFail();
    }

    public function test_checklist_is_limited_to_the_target_level(): void
    {
        $s = $this->createScenario();

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => ['2' => [true]], 'ajukan' => false])
            ->assertStatus(422);

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => ['3' => [true, false]], 'ajukan' => true])
            ->assertStatus(422);

        $ajuan = $this->ajuanMenunggu($s);

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', [
                'keputusan' => 'TERVERIFIKASI',
                'checklist' => ['3' => [true, false]],
            ])
            ->assertStatus(422);

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', [
                'keputusan' => 'TERVERIFIKASI',
                'checklist' => self::CHECKLIST,
                'level' => 5,
            ])
            ->assertJsonValidationErrors(['level']);
    }

    public function test_sync_stores_target_level_and_locks_submitted_mapping(): void
    {
        $s = $this->createScenario();
        $url = '/api/rencana-kegiatan/' . $s['kegiatan']->id . '/indikator';
        $id = $s['indikator']->id;

        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 4]])
            ->assertNoContent();
        $this->assertDatabaseHas('kegiatan_indikator', ['indikator_id' => $id, 'level' => 4]);

        $this->sebagai($s['verifikator'], 'web')
            ->getJson('/api/rencana-kegiatan/' . $s['kegiatan']->id)
            ->assertJsonPath('data.indikator.0.level', 4);

        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 3]])
            ->assertNoContent();
        $this->ajuanMenunggu($s);

        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 2]])
            ->assertStatus(409);
        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => []])
            ->assertStatus(409);
        $this->assertDatabaseHas('kegiatan_indikator', ['indikator_id' => $id, 'level' => 3]);
    }

    public function test_indicator_level_can_only_be_mapped_to_one_activity_per_period(): void
    {
        $s = $this->createScenario();
        $id = $s['indikator']->id;
        $lain = $s['kegiatan']->replicate();
        $lain->nama_kegiatan = 'Kegiatan Lain';
        $lain->save();
        $url = '/api/rencana-kegiatan/' . $lain->id . '/indikator';

        // Level 3 sudah dipakai kegiatan skenario
        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 3]])
            ->assertStatus(422)
            ->assertJsonPath('message', 'Indikator 1 Level 3 sudah dipakai kegiatan "Kegiatan Pengujian".');

        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 2]])
            ->assertNoContent();

        // Mengubah ke level yang sudah dipakai juga ditolak; menyimpan ulang tanpa perubahan tetap boleh
        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 3]])
            ->assertStatus(422);
        $this->sebagai($s['verifikator'], 'web')
            ->putJson($url, ['indikator_ids' => [$id], 'levels' => [$id => 2]])
            ->assertNoContent();
    }

    public function test_pic_can_save_draft_checklist_then_submit(): void
    {
        $s = $this->createScenario();

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => false])
            ->assertCreated()
            ->assertJsonPath('data.status', 'DRAFT')
            ->assertJsonPath('data.checklist.3', [true, true])
            ->assertJsonPath('data.pengaju', null);

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertSuccessful()
            ->assertJsonPath('data.status', 'MENUNGGU')
            ->assertJsonPath('data.pengaju', $s['pic']->name)
            ->assertJsonPath('data.indikator.kode', '1');

        $this->assertDatabaseCount('ajuan_bukti', 1);
        $log = AuditLog::query()
            ->where('action', 'rencana-kegiatan.ajuan-bukti.update')
            ->latest('created_at')
            ->firstOrFail();
        $this->assertSame('DRAFT', $log->context['before']['status']);
        $this->assertSame('MENUNGGU', $log->context['after']['status']);
        $this->assertSame(self::CHECKLIST, $log->context['after']['checklist']);
    }

    public function test_submit_requires_an_uploaded_document(): void
    {
        $s = $this->createScenario(denganDokumen: false);

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertStatus(422);
    }

    public function test_only_the_pic_operator_can_save_checklist(): void
    {
        $s = $this->createScenario();

        foreach ([$this->createUser(UserRole::OPERATOR), $s['verifikator']] as $actor) {
            $this->sebagai($actor, 'web')
                ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => false])
                ->assertForbidden();
        }
    }

    public function test_unmapped_indicator_is_rejected(): void
    {
        $s = $this->createScenario();
        $lain = IndikatorEPSS::create([
            'aspek_id' => $s['indikator']->aspek_id,
            'kode' => '2',
            'nama' => 'Indikator Lain',
            'deskripsi' => 'Tidak dipetakan.',
            'bobot' => '50.0000',
        ]);

        $this->sebagai($s['pic'], 'web')
            ->putJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/ajuan-bukti/' . $lain->id, [
                'checklist' => self::CHECKLIST,
                'ajukan' => false,
            ])
            ->assertNotFound();
    }

    public function test_waiting_submission_cannot_be_changed_by_operator(): void
    {
        $s = $this->createScenario();
        $this->ajuanMenunggu($s);

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => [], 'ajukan' => false])
            ->assertStatus(409);
    }

    public function test_verifikator_approves_with_level(): void
    {
        $s = $this->createScenario();
        $ajuan = $this->ajuanMenunggu($s);

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', [
                'keputusan' => 'TERVERIFIKASI',
                'checklist' => self::CHECKLIST,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'TERVERIFIKASI')
            ->assertJsonPath('data.level', 3)
            ->assertJsonPath('data.catatan', null)
            ->assertJsonPath('data.verifikator', $s['verifikator']->name);
    }

    public function test_verifikator_requests_revision_with_note_and_operator_can_resubmit(): void
    {
        $s = $this->createScenario();
        $ajuan = $this->ajuanMenunggu($s);

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', [
                'keputusan' => 'PERBAIKAN',
                'checklist' => self::CHECKLIST,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('catatan');

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', [
                'keputusan' => 'PERBAIKAN',
                'checklist' => self::CHECKLIST,
                'catatan' => '  Lengkapi SK.  ',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'PERBAIKAN')
            ->assertJsonPath('data.level', null)
            ->assertJsonPath('data.catatan', 'Lengkapi SK.');

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertSuccessful()
            ->assertJsonPath('data.status', 'MENUNGGU');
    }

    public function test_verifikator_can_mark_files_that_must_be_reuploaded(): void
    {
        $s = $this->createScenario();
        $ajuan = $this->ajuanMenunggu($s);
        $dokumen = DokumenBukti::firstOrFail();
        $url = '/api/ajuan-bukti/' . $ajuan->id . '/verifikasi';
        $revisi = ['keputusan' => 'PERBAIKAN', 'checklist' => self::CHECKLIST, 'catatan' => 'Berkas salah.'];

        // Berkas yang tidak tertaut ke indikator ajuan ditolak
        $lain = $dokumen->replicate();
        $lain->storage_key = 'bukti/lain.pdf';
        $lain->save();
        $this->sebagai($s['verifikator'], 'web')
            ->patchJson($url, [...$revisi, 'berkas_perbaikan' => [$lain->id]])
            ->assertStatus(422);

        $this->patchJson($url, [...$revisi, 'berkas_perbaikan' => [$dokumen->id]])
            ->assertOk()
            ->assertJsonPath('data.berkas_perbaikan', [$dokumen->id]);

        // Diajukan ulang lalu disetujui: tanda berkas dihapus
        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertSuccessful()
            ->assertJsonPath('data.berkas_perbaikan', [$dokumen->id]);
        $this->sebagai($s['verifikator'], 'web')
            ->patchJson($url, ['keputusan' => 'TERVERIFIKASI', 'checklist' => self::CHECKLIST])
            ->assertOk()
            ->assertJsonPath('data.berkas_perbaikan', []);

        // Cabut verifikasi juga bisa menandai berkas
        $this->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/cabut', ['catatan' => 'Salah tahun.', 'berkas_perbaikan' => [$dokumen->id]])
            ->assertOk()
            ->assertJsonPath('data.berkas_perbaikan', [$dokumen->id]);
    }

    public function test_only_waiting_submission_can_be_decided(): void
    {
        $s = $this->createScenario();

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => false])
            ->assertSuccessful();

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . AjuanBukti::firstOrFail()->id . '/verifikasi', [
                'keputusan' => 'TERVERIFIKASI',
                'checklist' => self::CHECKLIST,
            ])
            ->assertStatus(409);
    }

    public function test_operator_cannot_verify_and_locked_period_cannot_be_verified(): void
    {
        $s = $this->createScenario();
        $ajuan = $this->ajuanMenunggu($s);
        $payload = ['keputusan' => 'TERVERIFIKASI', 'checklist' => self::CHECKLIST];

        $this->sebagai($s['pic'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', $payload)
            ->assertForbidden();

        $s['periode']->status = StatusPeriode::TERKUNCI;
        $s['periode']->save();

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', $payload)
            ->assertForbidden();

        $this->assertSame(StatusAjuanBukti::MENUNGGU, $ajuan->refresh()->status);
    }

    public function test_uploaded_file_can_be_downloaded_submitted_and_verified(): void
    {
        Storage::fake();
        $s = $this->createScenario(denganDokumen: false);
        $base = '/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti';

        $dokumenId = $this->sebagai($s['pic'], 'web')
            ->post($base, [
                'file' => UploadedFile::fake()->create('bukti.pdf', 100, 'application/pdf'),
                'evidence_date' => today()->toDateString(),
                'indikator_ids' => [$s['indikator']->id],
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->json('data.id');

        Storage::assertExists(DokumenBukti::findOrFail($dokumenId)->storage_key);

        $this->sebagai($s['verifikator'], 'web')
            ->get($base . '/' . $dokumenId . '/download')
            ->assertOk()
            ->assertDownload('bukti.pdf');

        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertCreated();

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . AjuanBukti::firstOrFail()->id . '/verifikasi', [
                'keputusan' => 'TERVERIFIKASI',
                'checklist' => self::CHECKLIST,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'TERVERIFIKASI')
            ->assertJsonPath('data.level', 3);
    }

    public function test_period_zip_export_contains_files_per_domain_and_indicator(): void
    {
        Storage::fake();
        $s = $this->createScenario(denganDokumen: false);

        $this->sebagai($s['pic'], 'web')
            ->post('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti', [
                'file' => UploadedFile::fake()->create('SK Tim.pdf', 10, 'application/pdf'),
                'evidence_date' => today()->toDateString(),
                'indikator_ids' => [$s['indikator']->id],
            ], ['Accept' => 'application/json'])
            ->assertCreated();

        $response = $this->sebagai($s['pic'], 'web')
            ->get('/api/periode-evaluasi/' . $s['periode']->id . '/ekspor-bukti')
            ->assertOk();

        $zip = new \ZipArchive();
        $zip->open($response->baseResponse->getFile()->getPathname());
        $nama = $zip->getNameIndex(0);
        $zip->close();

        $this->assertStringStartsWith('Domain 1 - Domain Pengujian/Indikator 1 - Indikator Pengujian/Kegiatan Pengujian/', $nama);
        $this->assertStringEndsWith('-SK Tim.pdf', $nama);

        $this->sebagai($this->createUser(UserRole::SUPER_ADMIN_BIDANG), 'web')
            ->get('/api/periode-evaluasi/' . $s['periode']->id . '/ekspor-bukti')
            ->assertForbidden();
    }

    public function test_period_zip_export_works_on_disks_without_local_path(): void
    {
        // Tiruan disk S3/MinIO: path() tidak tersedia, berkas hanya bisa dibaca lewat stream
        $fake = Storage::fake();
        Storage::set(config('filesystems.default'), new class($fake->getDriver(), $fake->getAdapter(), $fake->getConfig()) extends \Illuminate\Filesystem\FilesystemAdapter {
            public function path($path)
            {
                throw new \LogicException('Disk ini tidak punya path lokal.');
            }
        });
        $s = $this->createScenario(denganDokumen: false);

        $this->sebagai($s['pic'], 'web')
            ->post('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti', [
                'file' => UploadedFile::fake()->createWithContent('SK Tim.pdf', '%PDF-1.4 isi bukti'),
                'evidence_date' => today()->toDateString(),
                'indikator_ids' => [$s['indikator']->id],
            ], ['Accept' => 'application/json'])
            ->assertCreated();

        $response = $this->sebagai($s['pic'], 'web')
            ->get('/api/periode-evaluasi/' . $s['periode']->id . '/ekspor-bukti')
            ->assertOk();

        $zip = new \ZipArchive();
        $zip->open($response->baseResponse->getFile()->getPathname());
        $isi = $zip->getFromIndex(0);
        $nama = $zip->getNameIndex(0);
        $zip->close();

        $this->assertStringEndsWith('-SK Tim.pdf', $nama);
        $this->assertSame('%PDF-1.4 isi bukti', $isi);
    }

    public function test_period_listing_returns_its_submissions(): void
    {
        $s = $this->createScenario();
        $this->ajuanMenunggu($s);

        $this->sebagai($s['verifikator'], 'web')
            ->getJson('/api/periode-evaluasi/' . $s['periode']->id . '/ajuan-bukti')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.kegiatan_id', $s['kegiatan']->id)
            ->assertJsonPath('data.0.status', 'MENUNGGU');

        $this->sebagai($this->createUser(UserRole::SUPER_ADMIN_BIDANG), 'web')
            ->getJson('/api/periode-evaluasi/' . $s['periode']->id . '/ajuan-bukti')
            ->assertForbidden();
    }

    public function test_operator_cannot_list_submissions_for_draft_period(): void
    {
        $scenario = $this->createScenario(StatusPeriode::DRAFT);

        AjuanBukti::forceCreate([
            'kegiatan_id' => $scenario['kegiatan']->id,
            'indikator_id' => $scenario['indikator']->id,
            'status' => StatusAjuanBukti::DRAFT->value,
            'checklist' => [],
        ]);

        $this->sebagai($scenario['pic'], 'web')
            ->getJson(
                '/api/periode-evaluasi/' . $scenario['periode']->id . '/ajuan-bukti'
            )
            ->assertForbidden();
    }

    // Kegiatan kedua milik PIC yang sama, berkas skenario ditautkan ke sana
    private function denganTautan(array $s): array
    {
        Storage::fake();
        $dokumen = DokumenBukti::firstOrFail();
        Storage::put($dokumen->storage_key, 'isi');
        $kedua = $s['kegiatan']->replicate();
        $kedua->nama_kegiatan = 'Kegiatan Kedua';
        $kedua->save();

        $this->sebagai($s['pic'], 'web')
            ->postJson('/api/rencana-kegiatan/' . $kedua->id . '/dokumen-bukti/' . $dokumen->id . '/tautan')
            ->assertCreated();

        return [$dokumen, $kedua, DokumenBukti::where('kegiatan_id', $kedua->id)->firstOrFail()];
    }

    public function test_unlink_removes_only_that_activitys_copy(): void
    {
        $s = $this->createScenario();
        [$dokumen, $kedua, $tautan] = $this->denganTautan($s);

        $this->sebagai($s['pic'], 'web')
            ->deleteJson('/api/rencana-kegiatan/' . $kedua->id . '/dokumen-bukti/' . $tautan->id . '/tautan')
            ->assertNoContent();

        $this->assertModelMissing($tautan);
        $this->assertModelExists($dokumen);
        Storage::assertExists($dokumen->storage_key);
    }

    public function test_linked_file_points_to_its_original(): void
    {
        $s = $this->createScenario();
        [$dokumen, $kedua] = $this->denganTautan($s);

        $this->sebagai($s['pic'], 'web')
            ->getJson('/api/rencana-kegiatan/' . $kedua->id . '/dokumen-bukti')
            ->assertJsonPath('data.0.sumber.dokumen_id', $dokumen->id)
            ->assertJsonPath('data.0.sumber.nama_kegiatan', 'Kegiatan Pengujian');
        $this->getJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti')
            ->assertJsonPath('data.0.sumber', null);
    }

    public function test_destroy_removes_every_linked_copy_and_the_file(): void
    {
        $s = $this->createScenario();
        [$dokumen, , $tautan] = $this->denganTautan($s);

        $this->sebagai($s['pic'], 'web')
            ->deleteJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti/' . $dokumen->id)
            ->assertNoContent();

        $this->assertModelMissing($tautan);
        $this->assertModelMissing($dokumen);
        Storage::assertMissing($dokumen->storage_key);
    }

    public function test_document_cannot_be_deleted_after_verification_or_period_lock(): void
    {
        $s = $this->createScenario();
        $ajuan = $this->ajuanMenunggu($s);
        $dokumen = DokumenBukti::firstOrFail();
        $url = '/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti/' . $dokumen->id;

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', ['keputusan' => 'TERVERIFIKASI', 'checklist' => self::CHECKLIST])
            ->assertOk();
        $this->sebagai($s['pic'], 'web')->deleteJson($url)->assertStatus(409);
        $this->sebagai($s['pic'], 'web')->deleteJson($url . '/tautan')->assertStatus(409);

        $terkunci = $this->createScenario(StatusPeriode::TERKUNCI);
        $dokumenTerkunci = DokumenBukti::where('kegiatan_id', $terkunci['kegiatan']->id)->firstOrFail();
        $this->sebagai($terkunci['pic'], 'web')
            ->deleteJson('/api/rencana-kegiatan/' . $terkunci['kegiatan']->id . '/dokumen-bukti/' . $dokumenTerkunci->id)
            ->assertStatus(409);
        $this->assertModelExists($dokumen);
        $this->assertModelExists($dokumenTerkunci);
    }

    public function test_deleting_a_file_withdraws_a_waiting_submission(): void
    {
        $s = $this->createScenario();
        Storage::fake();
        $ajuan = $this->ajuanMenunggu($s);
        $dokumen = DokumenBukti::firstOrFail();

        $this->sebagai($s['pic'], 'web')
            ->deleteJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti/' . $dokumen->id . '/tautan')
            ->assertNoContent();

        $ajuan->refresh();
        $this->assertSame(StatusAjuanBukti::DRAFT, $ajuan->status);
        $this->assertNull($ajuan->diajukan_pada);
    }

    public function test_verifikator_can_revoke_a_verified_submission_back_to_revision(): void
    {
        $s = $this->createScenario();
        $ajuan = $this->ajuanMenunggu($s);
        $cabut = '/api/ajuan-bukti/' . $ajuan->id . '/cabut';

        // Belum terverifikasi: tidak bisa dicabut
        $this->sebagai($s['verifikator'], 'web')->patchJson($cabut, ['catatan' => 'Salah'])->assertStatus(409);

        $this->patchJson('/api/ajuan-bukti/' . $ajuan->id . '/verifikasi', ['keputusan' => 'TERVERIFIKASI', 'checklist' => self::CHECKLIST])
            ->assertOk();
        $this->patchJson($cabut, [])->assertJsonValidationErrors(['catatan']);
        $this->sebagai($s['pic'], 'web')->patchJson($cabut, ['catatan' => 'Salah'])->assertForbidden();

        $this->sebagai($s['verifikator'], 'web')
            ->patchJson($cabut, ['catatan' => 'Berkas ternyata dari tahun lalu.'])
            ->assertOk()
            ->assertJsonPath('data.status', 'PERBAIKAN')
            ->assertJsonPath('data.level', null)
            ->assertJsonPath('data.catatan', 'Berkas ternyata dari tahun lalu.');

        // Operator bisa memperbaiki lalu mengajukan ulang
        $this->sebagai($s['pic'], 'web')
            ->putJson($this->updateUrl($s), ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertSuccessful();
    }

    // Indikator tambahan yang dipetakan ke kegiatan skenario
    private function indikatorTambahan(array $s, string $kode): IndikatorEPSS
    {
        $indikator = IndikatorEPSS::create([
            'aspek_id' => $s['indikator']->aspek_id,
            'kode' => $kode,
            'nama' => "Indikator {$kode}",
            'deskripsi' => 'Indikator tambahan pengujian.',
            'bobot' => '10.0000',
        ]);
        $kriteria = KriteriaLevel::create([
            'indikator_id' => $indikator->id,
            'level' => 3,
            'nama_level' => 'Level 3',
            'deskripsi' => 'Kriteria level pengujian.',
        ]);
        foreach ([1, 2] as $urutan) {
            PersyaratanBukti::create(['kriteria_level_id' => $kriteria->id, 'urutan' => $urutan, 'deskripsi' => "Persyaratan {$urutan}"]);
        }
        KegiatanIndikator::create([
            'kegiatan_id' => $s['kegiatan']->id,
            'indikator_id' => $indikator->id,
            'level' => 3,
            'created_by' => $s['verifikator']->id,
        ]);

        return $indikator;
    }

    // Satu output untuk dua indikator; berkas output yang sama diterima di indikator A tapi perlu perbaikan di B
    private function denganOutputDiterimaDanDitolak(array $s): array
    {
        $ditolak = $this->indikatorTambahan($s, '2');
        $output = $s['kegiatan']->outputDiharapkan()->create(['judul' => 'Laporan Survei', 'urutan' => 0]);
        $output->indikator()->sync([$s['indikator']->id, $ditolak->id]);

        $lama = DokumenBukti::firstOrFail();
        $lama->forceFill(['output_id' => $output->id])->save();
        $lama->indikator()->sync([$s['indikator']->id, $ditolak->id]);

        AjuanBukti::forceCreate([
            'kegiatan_id' => $s['kegiatan']->id,
            'indikator_id' => $s['indikator']->id,
            'status' => StatusAjuanBukti::TERVERIFIKASI,
            'checklist' => self::CHECKLIST,
            'level' => 3,
        ]);
        $ajuanDitolak = AjuanBukti::forceCreate([
            'kegiatan_id' => $s['kegiatan']->id,
            'indikator_id' => $ditolak->id,
            'status' => StatusAjuanBukti::PERBAIKAN,
            'checklist' => [],
            'catatan' => 'Berkas tidak sesuai untuk indikator ini.',
        ]);

        return [$ditolak, $output, $lama, $ajuanDitolak];
    }

    private function indikatorBerkas(DokumenBukti $dokumen): array
    {
        return $dokumen->indikator()->pluck('indikator_epss.id')->sort()->values()->all();
    }

    private function unggahKeOutput(array $s, string $outputId): \Illuminate\Testing\TestResponse
    {
        return $this->sebagai($s['pic'], 'web')->post('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti', [
            'file' => UploadedFile::fake()->create('revisi.pdf', 100, 'application/pdf'),
            'evidence_date' => today()->toDateString(),
            'output_id' => $outputId,
        ], ['Accept' => 'application/json']);
    }

    public function test_output_upload_only_links_indicators_that_are_still_open(): void
    {
        Storage::fake();
        $s = $this->createScenario();
        [$ditolak, $output, $lama] = $this->denganOutputDiterimaDanDitolak($s);

        $baru = $this->unggahKeOutput($s, $output->id)
            ->assertCreated()
            ->assertJsonPath('data.output_id', $output->id)
            ->assertJsonPath('data.indikator_ids', [$ditolak->id])
            ->json('data.id');

        // Bukti indikator yang sudah terverifikasi tidak berubah
        $this->assertSame([$ditolak->id], $this->indikatorBerkas(DokumenBukti::findOrFail($baru)));
        $this->assertEqualsCanonicalizing([$s['indikator']->id, $ditolak->id], $this->indikatorBerkas($lama));
    }

    public function test_output_upload_is_rejected_when_every_output_indicator_is_locked(): void
    {
        Storage::fake();
        $s = $this->createScenario();
        [, $output, , $ajuanDitolak] = $this->denganOutputDiterimaDanDitolak($s);
        $ajuanDitolak->forceFill(['status' => StatusAjuanBukti::MENUNGGU])->save();

        $this->unggahKeOutput($s, $output->id)->assertStatus(409);
        $this->assertSame(1, DokumenBukti::count());
    }

    public function test_output_file_can_be_unlinked_from_the_rejected_indicator_only(): void
    {
        $s = $this->createScenario();
        [$ditolak, , $lama] = $this->denganOutputDiterimaDanDitolak($s);
        $luarOutput = $this->indikatorTambahan($s, '3');
        $url = '/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti/' . $lama->id . '/indikator';

        // Melepas indikator yang sudah terverifikasi tetap ditolak
        $this->sebagai($s['pic'], 'web')
            ->putJson($url, ['indikator_ids' => [$ditolak->id]])
            ->assertStatus(409);
        // Indikator di luar output tidak boleh ditautkan ke berkas output
        $this->putJson($url, ['indikator_ids' => [$s['indikator']->id, $ditolak->id, $luarOutput->id]])
            ->assertStatus(422);

        $this->putJson($url, ['indikator_ids' => [$s['indikator']->id]])
            ->assertOk()
            ->assertJsonPath('data.indikator_ids', [$s['indikator']->id]);
        $this->assertSame([$s['indikator']->id], $this->indikatorBerkas($lama));

        // Ada berkas umum untuk indikator yang ditolak, tapi output-nya belum punya berkas untuk indikator itu:
        // belum bisa diajukan ulang
        $umum = $lama->replicate(['output_id']);
        $umum->forceFill(['output_id' => null, 'storage_key' => 'bukti/umum.pdf'])->save();
        $umum->indikator()->sync([$ditolak->id]);
        $this->putJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/ajuan-bukti/' . $ditolak->id, ['checklist' => self::CHECKLIST, 'ajukan' => true])
            ->assertStatus(422)
            ->assertJsonPath('message', fn (string $pesan) => str_contains($pesan, 'Belum diunggah: Laporan Survei'));

        // Bisa ditautkan kembali selama indikatornya masih terbuka
        $this->putJson($url, ['indikator_ids' => [$s['indikator']->id, $ditolak->id]])->assertOk();
        $this->assertEqualsCanonicalizing([$s['indikator']->id, $ditolak->id], $this->indikatorBerkas($lama));
    }

    public function test_output_file_with_legacy_links_outside_its_output_can_still_be_unlinked(): void
    {
        $s = $this->createScenario();
        [$ditolak, , $lama] = $this->denganOutputDiterimaDanDitolak($s);
        // Data lama: berkas output juga tertaut ke indikator di luar output-nya
        $luarOutput = $this->indikatorTambahan($s, '3');
        $lama->indikator()->attach($luarOutput->id);

        $this->sebagai($s['pic'], 'web')
            ->putJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti/' . $lama->id . '/indikator', [
                'indikator_ids' => [$s['indikator']->id, $luarOutput->id],
            ])
            ->assertOk();
        $this->assertEqualsCanonicalizing([$s['indikator']->id, $luarOutput->id], $this->indikatorBerkas($lama));
        $this->assertNotContains($ditolak->id, $this->indikatorBerkas($lama));
    }

    public function test_resyncing_outputs_keeps_per_file_indicator_links(): void
    {
        Storage::fake();
        $s = $this->createScenario();
        [$ditolak, $output, $lama] = $this->denganOutputDiterimaDanDitolak($s);
        $baru = DokumenBukti::findOrFail($this->unggahKeOutput($s, $output->id)->assertCreated()->json('data.id'));
        $this->sebagai($s['pic'], 'web')
            ->putJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/dokumen-bukti/' . $lama->id . '/indikator', [
                'indikator_ids' => [$s['indikator']->id],
            ])
            ->assertOk();

        $tambahan = $this->indikatorTambahan($s, '3');
        $sync = fn (array $indikatorIds) => $this->sebagai($s['verifikator'], 'web')
            ->putJson('/api/rencana-kegiatan/' . $s['kegiatan']->id . '/output-diharapkan', [
                'output' => [['id' => $output->id, 'judul' => 'Laporan Survei', 'indikator_ids' => $indikatorIds]],
            ]);

        // Indikator output tidak berubah: pengecualian per berkas tetap
        $sync([$s['indikator']->id, $ditolak->id])->assertOk();
        $this->assertSame([$s['indikator']->id], $this->indikatorBerkas($lama));
        $this->assertSame([$ditolak->id], $this->indikatorBerkas($baru));

        // Indikator baru di output ikut ditautkan ke semua berkas output, dan dilepas lagi bila dikeluarkan
        $sync([$s['indikator']->id, $ditolak->id, $tambahan->id])->assertOk();
        $this->assertEqualsCanonicalizing([$s['indikator']->id, $tambahan->id], $this->indikatorBerkas($lama));
        $this->assertEqualsCanonicalizing([$ditolak->id, $tambahan->id], $this->indikatorBerkas($baru));

        $sync([$s['indikator']->id, $ditolak->id])->assertOk();
        $this->assertSame([$s['indikator']->id], $this->indikatorBerkas($lama));
        $this->assertSame([$ditolak->id], $this->indikatorBerkas($baru));
    }
}
