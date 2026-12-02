<?php

namespace App\Policies;

use App\Enums\StatusMetadata;
use App\Enums\UserRole;
use App\Models\MetadataKegiatan;
use App\Models\User;

/**
 * Hak akses Metadata Statistik Sektoral:
 * - OPERATOR: buat baru, ubah saat Draft/Perlu perbaikan, hapus saat Draft (miliknya sendiri).
 * - VERIFIKATOR: melihat semua data dan memutus pengajuan yang Sedang diperiksa.
 * - SUPER_ADMIN_BIDANG: hanya melihat semua data.
 */
class MetadataKegiatanPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->status_aktif
            && in_array($user->role, [
                UserRole::SUPER_ADMIN_BIDANG,
                UserRole::VERIFIKATOR,
                UserRole::OPERATOR,
            ], true);
    }

    public function view(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $user->status_aktif && (
            in_array($user->role, [
                UserRole::SUPER_ADMIN_BIDANG,
                UserRole::VERIFIKATOR,
            ], true)
            || $this->milikOperator($user, $metadataKegiatan)
        );
    }

    public function create(User $user): bool
    {
        return $user->status_aktif
            && $user->role === UserRole::OPERATOR;
    }

    public function update(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $user->status_aktif
            && $user->role === UserRole::OPERATOR
            && $this->milikOperator($user, $metadataKegiatan)
            && in_array($metadataKegiatan->status, [
                StatusMetadata::DRAFT->value,
                StatusMetadata::PERLU_PERBAIKAN->value,
            ], true);
    }

    public function delete(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $user->status_aktif
            && $user->role === UserRole::OPERATOR
            && $this->milikOperator($user, $metadataKegiatan)
            && $metadataKegiatan->status === StatusMetadata::DRAFT->value;
    }

    public function putuskan(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $user->status_aktif
            && $user->role === UserRole::VERIFIKATOR;
    }

    private function milikOperator(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $user->role === UserRole::OPERATOR
            && $metadataKegiatan->created_by === $user->id;
    }
}
