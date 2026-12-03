<?php

namespace Tests\Feature\Metadata;

use App\Enums\StatusMetadata;
use App\Enums\UserRole;
use App\Models\MetadataKegiatan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MetadataKegiatanVerificationTest extends TestCase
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

    private function sebagai(User $user): static
    {
        $this->app['auth']->forgetGuards();

        return $this->actingAs($user, 'web');
    }

    /**
     * @return array<string, mixed>
     */
    private function payloadDasar(string $kode = 'MSB-2026-901', array $tambahan = []): array
    {
        return [
            'kode' => $kode,
            'judul_kegiatan' => 'Survei Kepuasan Masyarakat',
            'instansi' => 'Dinas Sosial Kota Bogor',
            'tahun' => '2026',
            'cara_pengumpulan' => 'Survei',
            'form' => [
                'halamanAwal' => [
                    'judulKegiatan' => 'Survei Kepuasan Masyarakat',
                    'tahun' => '2026',
                    'caraPengumpulan' => 'Survei',
                ],
            ],
            'variabel' => [
                ['vId' => 1, 'tipeData' => 'Numerik'],
            ],
            'indikator' => [
                'kodeKegiatan' => 'KEG-001',
                'baris' => [
                    ['id' => 1, 'nama' => 'Indeks Kepuasan'],
                ],
            ],
            ...$tambahan,
        ];
    }

    public function test_operator_dapat_simpan_draft_ajukan_revisi_hingga_diterima(): void
    {
        $operator = $this->createUser(UserRole::OPERATOR);
        $verifikator = $this->createUser(UserRole::VERIFIKATOR);

        // 1. Simpan sebagai Draft; kiriman `status` dari klien diabaikan server.
        $resDraft = $this->sebagai($operator)
            ->postJson('/api/metadata-kegiatan', $this->payloadDasar('MSB-2026-901', [
                'status' => StatusMetadata::DITERIMA->value,
                'ajukan' => false,
            ]));

        $resDraft->assertCreated()
            ->assertJsonPath('data.status', StatusMetadata::DRAFT->value)
            ->assertJsonPath('data.diajukan_pada', null)
            ->assertJsonPath('data.pembuat', $operator->name);

        $id = $resDraft->json('data.id');

        // 2. Operator mengajukan (Draft -> Sedang diperiksa).
        $resAjukan = $this->sebagai($operator)
            ->putJson("/api/metadata-kegiatan/{$id}", $this->payloadDasar('MSB-2026-901', [
                'ajukan' => true,
            ]));

        $resAjukan->assertOk()
            ->assertJsonPath('data.status', StatusMetadata::SEDANG_DIPERIKSA->value);
        $this->assertNotNull($resAjukan->json('data.diajukan_pada'));

        // 3. Saat Sedang diperiksa, operator tidak boleh mengubah atau menghapus.
        $this->sebagai($operator)
            ->putJson("/api/metadata-kegiatan/{$id}", $this->payloadDasar('MSB-2026-901', [
                'ajukan' => false,
            ]))
            ->assertForbidden();

        $this->sebagai($operator)
            ->postJson('/api/metadata-kegiatan', $this->payloadDasar('MSB-2026-901', [
                'ajukan' => false,
            ]))
            ->assertForbidden();

        $this->sebagai($operator)
            ->deleteJson("/api/metadata-kegiatan/{$id}")
            ->assertForbidden();

        // 4. Verifikator mengembalikan dengan status Perlu perbaikan (catatan wajib).
        $this->sebagai($verifikator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::PERLU_PERBAIKAN->value,
                'catatan' => '',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['catatan']);

        $resPerbaikan = $this->sebagai($verifikator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::PERLU_PERBAIKAN->value,
                'catatan' => 'Lengkapi definisi variabel.',
            ]);

        $resPerbaikan->assertOk()
            ->assertJsonPath('data.status', StatusMetadata::PERLU_PERBAIKAN->value)
            ->assertJsonPath('data.catatan_verifikator', 'Lengkapi definisi variabel.')
            ->assertJsonPath('data.verifikator', $verifikator->name);

        // 5. Saat Perlu perbaikan, operator tidak bisa hapus, bisa simpan revisi tanpa ajukan.
        $this->sebagai($operator)
            ->deleteJson("/api/metadata-kegiatan/{$id}")
            ->assertForbidden();

        $resRevisi = $this->sebagai($operator)
            ->putJson("/api/metadata-kegiatan/{$id}", $this->payloadDasar('MSB-2026-901', [
                'judul_kegiatan' => 'Survei Kepuasan Masyarakat Revisi',
                'ajukan' => false,
            ]));

        $resRevisi->assertOk()
            ->assertJsonPath('data.status', StatusMetadata::PERLU_PERBAIKAN->value)
            ->assertJsonPath('data.catatan_verifikator', 'Lengkapi definisi variabel.');

        // 6. Operator mengajukan ulang -> Sedang diperiksa, catatan dikosongkan.
        $resAjukanUlang = $this->sebagai($operator)
            ->putJson("/api/metadata-kegiatan/{$id}", $this->payloadDasar('MSB-2026-901', [
                'judul_kegiatan' => 'Survei Kepuasan Masyarakat Final',
                'ajukan' => true,
            ]));

        $resAjukanUlang->assertOk()
            ->assertJsonPath('data.status', StatusMetadata::SEDANG_DIPERIKSA->value)
            ->assertJsonPath('data.catatan_verifikator', null);

        // 7. Verifikator menerima (catatan boleh kosong) -> Diterima, form terkunci.
        $resTerima = $this->sebagai($verifikator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::DITERIMA->value,
            ]);

        $resTerima->assertOk()
            ->assertJsonPath('data.status', StatusMetadata::DITERIMA->value)
            ->assertJsonPath('data.catatan_verifikator', null)
            ->assertJsonPath('data.verifikator', $verifikator->name);

        $this->sebagai($operator)
            ->putJson("/api/metadata-kegiatan/{$id}", $this->payloadDasar('MSB-2026-901'))
            ->assertForbidden();

        // Putusan ulang terhadap baris yang sudah Diterima ditolak 409.
        $this->sebagai($verifikator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::DITOLAK->value,
                'catatan' => 'Tidak boleh diubah.',
            ])
            ->assertStatus(409);
    }

    public function test_jalur_ditolak_final_dan_otorisasi_peran(): void
    {
        $operator = $this->createUser(UserRole::OPERATOR);
        $admin = $this->createUser(UserRole::SUPER_ADMIN_BIDANG);
        $verifikator = $this->createUser(UserRole::VERIFIKATOR);

        // Operator langsung ajukan saat create.
        $resCreate = $this->sebagai($operator)
            ->postJson('/api/metadata-kegiatan', $this->payloadDasar('MSB-2026-902', [
                'ajukan' => true,
            ]));

        $resCreate->assertCreated()
            ->assertJsonPath('data.status', StatusMetadata::SEDANG_DIPERIKSA->value);

        $id = $resCreate->json('data.id');

        // Operator dan SUPER_ADMIN_BIDANG tidak boleh memutus.
        $this->sebagai($operator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::DITERIMA->value,
            ])
            ->assertForbidden();

        $this->sebagai($admin)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::DITERIMA->value,
            ])
            ->assertForbidden();

        // SUPER_ADMIN_BIDANG tidak punya akses ke layanan metadata sama sekali.
        $this->sebagai($admin)->getJson('/api/metadata-kegiatan')->assertForbidden();
        $this->sebagai($admin)->getJson("/api/metadata-kegiatan/{$id}")->assertForbidden();

        // Ditolak wajib catatan.
        $this->sebagai($verifikator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::DITOLAK->value,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['catatan']);

        // Verifikator menolak dengan catatan -> final.
        $this->sebagai($verifikator)
            ->patchJson("/api/metadata-kegiatan/{$id}/putusan", [
                'keputusan' => StatusMetadata::DITOLAK->value,
                'catatan' => 'Duplikat dengan kegiatan lain.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', StatusMetadata::DITOLAK->value)
            ->assertJsonPath('data.catatan_verifikator', 'Duplikat dengan kegiatan lain.');

        // Operator terkunci dari update maupun delete pada status Ditolak.
        $this->sebagai($operator)
            ->putJson("/api/metadata-kegiatan/{$id}", $this->payloadDasar('MSB-2026-902', [
                'ajukan' => true,
            ]))
            ->assertForbidden();

        $this->sebagai($operator)
            ->deleteJson("/api/metadata-kegiatan/{$id}")
            ->assertForbidden();

        // Operator boleh menghapus miliknya jika masih Draft.
        $resDraft = $this->sebagai($operator)
            ->postJson('/api/metadata-kegiatan', $this->payloadDasar('MSB-2026-903'));
        $resDraft->assertCreated();

        $this->sebagai($operator)
            ->deleteJson('/api/metadata-kegiatan/'.$resDraft->json('data.id'))
            ->assertNoContent();

        $this->assertDatabaseMissing(MetadataKegiatan::class, [
            'id' => $resDraft->json('data.id'),
        ]);
    }
}
