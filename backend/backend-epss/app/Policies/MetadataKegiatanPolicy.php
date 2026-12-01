<?php

namespace App\Policies;

use App\Models\User;
use App\Enums\UserRole;
use App\Models\MetadataKegiatan;

/**
 * Hak akses Metadata Statistik Sektoral:
 * - OPERATOR: CRUD penuh, tetapi hanya untuk formulir buatannya sendiri.
 * - SUPER_ADMIN_BIDANG & VERIFIKATOR: hanya melihat semua data.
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
            && $this->milikOperator($user, $metadataKegiatan);
    }

    public function delete(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $this->update($user, $metadataKegiatan);
    }

    private function milikOperator(User $user, MetadataKegiatan $metadataKegiatan): bool
    {
        return $user->role === UserRole::OPERATOR
            && $metadataKegiatan->created_by === $user->id;
    }
}
