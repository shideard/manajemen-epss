<?php

namespace App\Http\Controllers;

use App\Enums\StatusPeriode;
use App\Http\Resources\PeriodeEvaluasiResource;
use App\Models\PeriodeEvaluasi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AktivasiPeriodeController extends Controller
{
    public function __invoke(
        Request $request,
        PeriodeEvaluasi $periode
    ): PeriodeEvaluasiResource {
        Gate::authorize('activate', $periode);

        $statusSebelum = null;
        $periodeAktif = DB::transaction(function () use (
            $periode,
            &$statusSebelum,
        ): PeriodeEvaluasi {
            $lockedPeriode = PeriodeEvaluasi::query()
                ->lockForUpdate()
                ->findOrFail($periode->id);

            abort_if(
                !in_array($lockedPeriode->status, [
                    StatusPeriode::DRAFT,
                    StatusPeriode::TERKUNCI,
                ], true),
                409,
                'Hanya periode DRAFT atau TERKUNCI yang dapat diaktifkan.'
            );

            $statusSebelum = $lockedPeriode->status->value;
            $lockedPeriode->status = StatusPeriode::AKTIF;
            $lockedPeriode->save();

            return $lockedPeriode;
        });

        $request->attributes->set('audit_context', [
            'before' => ['status' => $statusSebelum],
            'after' => ['status' => $periodeAktif->status->value],
        ]);

        return new PeriodeEvaluasiResource($periodeAktif);
    }
}
