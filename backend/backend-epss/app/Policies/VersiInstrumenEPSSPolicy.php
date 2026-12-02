<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\VersiInstrumenEPSS;

// Pengelolaan versi instrumen (impor & sunting isi) hanya untuk Super Admin Bidang
class VersiInstrumenEPSSPolicy
{
    private function superAdmin(User $actor): bool
    {
        return $actor->status_aktif
            && $actor->role === UserRole::SUPER_ADMIN_BIDANG;
    }

    public function viewAny(User $actor): bool
    {
        return $this->superAdmin($actor);
    }

    public function view(User $actor, VersiInstrumenEPSS $versi): bool
    {
        return $this->superAdmin($actor);
    }

    public function create(User $actor): bool
    {
        return $this->superAdmin($actor);
    }

    public function update(User $actor, VersiInstrumenEPSS $versi): bool
    {
        return $this->superAdmin($actor);
    }
}
