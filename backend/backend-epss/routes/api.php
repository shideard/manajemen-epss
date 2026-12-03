<?php

// Rute API aplikasi. Daftar import diurutkan alfabetis agar lolos Pint;
// keterangan kelompok rute ada langsung di dekat grupnya masing-masing.
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\ErrorLogController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\UserPasswordResetController;
use App\Http\Controllers\Admin\UserStatusController;
use App\Http\Controllers\Admin\VersiInstrumenController;
use App\Http\Controllers\AjuanBuktiController;
use App\Http\Controllers\AktivasiPeriodeController;
use App\Http\Controllers\Auth\PasswordController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RecoveryEmailController;
use App\Http\Controllers\ContohOutputController;
use App\Http\Controllers\DokumenBuktiController;
use App\Http\Controllers\EksporBuktiController;
use App\Http\Controllers\KunciPeriodeController;
use App\Http\Controllers\MetadataKegiatanController;
use App\Http\Controllers\PeriodeEvaluasiController;
use App\Http\Controllers\PeriodeIndikatorController;
use App\Http\Controllers\PilihanOpdController;
use App\Http\Controllers\PilihanPicController;
use App\Http\Controllers\PilihanVersiInstrumenController;
use App\Http\Controllers\PreferensiNotifikasiController;
use App\Http\Controllers\RencanaKegiatanController;
use App\Http\Controllers\RencanaKegiatanLengkapController;
use App\Http\Controllers\SyncRencanaKegiatanOutputController;
use App\Http\Middleware\EnforceSessionAge;
use App\Http\Middleware\RecordUserActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/email/verify/{id}/{hash}', [RecoveryEmailController::class, 'verify'])
    ->middleware(['signed:relative', 'throttle:6,1'])
    ->name('verification.verify');

Route::post('/password/forgot', [PasswordResetController::class, 'requestLink'])
    ->middleware('throttle:3,10')
    ->name('password.email');

Route::post('/password/reset', [PasswordResetController::class, 'reset'])
    ->middleware('throttle:5,10')
    ->name('password.update');

Route::middleware(['auth:sanctum', EnforceSessionAge::class, 'active', RecordUserActivity::class])->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::patch('/user/password', [PasswordController::class, 'update'])
        ->middleware('throttle:5,1')
        ->name('user.password.update');

    Route::put('/user/recovery-email', [RecoveryEmailController::class, 'update'])
        ->middleware('throttle:3,10')
        ->name('user.recovery-email.update');

    Route::middleware(['verified', 'password.current'])->group(function () {
        Route::get('/audit-logs', [AuditLogController::class, 'index'])
            ->name('audit-logs.index');

        Route::get('/error-logs', [ErrorLogController::class, 'index'])
            ->name('error-logs.index');

        Route::get('/user/notifikasi', [PreferensiNotifikasiController::class, 'show'])
            ->name('user.notifikasi.show');

        Route::put('/user/notifikasi', [PreferensiNotifikasiController::class, 'update'])
            ->name('user.notifikasi.update');

        Route::patch('/users/{user}/status', [
            UserStatusController::class,
            'update',
        ])->name('users.status.update');

        Route::post('/users/{user}/password-reset', UserPasswordResetController::class)
            ->middleware('throttle:5,1')
            ->name('users.password-reset');

        Route::post('/users', [UserController::class, 'store'])
            ->name('users.save');

        Route::get('/users', [UserController::class, 'index'])
            ->name('users.index');

        // Versi instrumen EPSS: dikelola Super Admin Bidang (impor CSV/XLSX & sunting isi per indikator)
        Route::get('/versi-instrumen', [VersiInstrumenController::class, 'index'])
            ->name('versi-instrumen.index');

        Route::post('/versi-instrumen', [VersiInstrumenController::class, 'store'])
            ->name('versi-instrumen.store');

        Route::get('/versi-instrumen/{versiInstrumen}', [VersiInstrumenController::class, 'show'])
            ->whereUuid('versiInstrumen')
            ->name('versi-instrumen.show');

        Route::patch('/versi-instrumen/{versiInstrumen}', [VersiInstrumenController::class, 'update'])
            ->whereUuid('versiInstrumen')
            ->name('versi-instrumen.update');

        Route::put('/versi-instrumen/{versiInstrumen}/indikator/{indikator}', [VersiInstrumenController::class, 'updateIndikator'])
            ->whereUuid('versiInstrumen')
            ->whereUuid('indikator')
            ->name('versi-instrumen.indikator.update');

        Route::get('/periode-evaluasi', [
            PeriodeEvaluasiController::class,
            'index',
        ])->name('periode-evaluasi.index');

        Route::post('/periode-evaluasi', [
            PeriodeEvaluasiController::class,
            'store',
        ])->name('periode-evaluasi.store');

        Route::get('/pengelolaan/periode-evaluasi', [
            PeriodeEvaluasiController::class,
            'managementIndex',
        ])->name('periode-evaluasi.management.index');

        Route::patch('/periode-evaluasi/{periode}/aktivasi',
            AktivasiPeriodeController::class
        )->name('periode-evaluasi.activate');

        Route::get('/pilihan/versi-instrumen',
            PilihanVersiInstrumenController::class
        )->name('pilihan.versi-instrumen');

        Route::patch('/periode-evaluasi/{periode}/kunci',
            KunciPeriodeController::class
        )->name('periode-evaluasi.lock');

        Route::get('/periode-evaluasi/{periode}', [
            PeriodeEvaluasiController::class,
            'show',
        ])->whereUuid('periode')
            ->name('periode-evaluasi.show');

        Route::patch('/periode-evaluasi/{periode}', [
            PeriodeEvaluasiController::class,
            'update',
        ])->whereUuid('periode')
            ->name('periode-evaluasi.update');

        Route::get('/pilihan/opd',
            PilihanOpdController::class)
            ->name('pilihan.opd');

        Route::get('/pilihan/pic',
            PilihanPicController::class)
            ->name('pilihan.pic');

        Route::post('/rencana-kegiatan', [
            RencanaKegiatanController::class,
            'store',
        ])->name('rencana-kegiatan.store');

        Route::get('/rencana-kegiatan', [RencanaKegiatanController::class, 'index']);

        Route::get('/rencana-kegiatan/{rencanaKegiatan}', [
            RencanaKegiatanController::class,
            'show',
        ])->whereUuid('rencanaKegiatan')
            ->name('rencana-kegiatan.show');

        Route::patch('/rencana-kegiatan/{rencanaKegiatan}', [
            RencanaKegiatanController::class,
            'update',
        ])->whereUuid('rencanaKegiatan')
            ->name('rencana-kegiatan.update');

        Route::put('/rencana-kegiatan/{rencanaKegiatan}/indikator',
            [RencanaKegiatanController::class, 'syncIndikator']
        )->whereUuid('rencanaKegiatan')
            ->name('rencana-kegiatan.indikator.sync');

        Route::get('/periode-evaluasi/{periode}/rencana-kegiatan-lengkap', RencanaKegiatanLengkapController::class
        )->whereUuid('periode')
            ->name('periode-evaluasi.rencana-kegiatan-lengkap');

        Route::get('/periode-evaluasi/{periode}/indikator', PeriodeIndikatorController::class
        )->whereUuid('periode')
            ->name('periode-evaluasi.indikator.index');

        Route::delete('/periode-evaluasi/{periode}', [
            PeriodeEvaluasiController::class,
            'destroy']
        )->name('periode-evaluasi.destroy');

        Route::delete('/rencana-kegiatan/{rencanaKegiatan}',
            [RencanaKegiatanController::class, 'destroy']
        );

        Route::post('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti',
            [DokumenBuktiController::class, 'store']
        )->whereUuid('rencanaKegiatan')
            ->name('rencana-kegiatan.dokumen-bukti.store');

        Route::get('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti',
            [DokumenBuktiController::class, 'index']
        )->whereUuid('rencanaKegiatan')
            ->name('rencana-kegiatan.dokumen-bukti.index');

        Route::post('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti/{dokumenBukti}/tautan',
            [DokumenBuktiController::class, 'link']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('dokumenBukti')
            ->name('rencana-kegiatan.dokumen-bukti.link');

        Route::delete('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti/{dokumenBukti}/tautan',
            [DokumenBuktiController::class, 'unlink']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('dokumenBukti')
            ->name('rencana-kegiatan.dokumen-bukti.unlink');

        Route::put('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti/{dokumenBukti}/indikator',
            [DokumenBuktiController::class, 'aturIndikator']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('dokumenBukti')
            ->name('rencana-kegiatan.dokumen-bukti.indikator');

        Route::delete('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti/{dokumenBukti}',
            [DokumenBuktiController::class, 'destroy']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('dokumenBukti')
            ->name('rencana-kegiatan.dokumen-bukti.destroy');

        Route::get('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti/{dokumenBukti}/download',
            [DokumenBuktiController::class, 'download']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('dokumenBukti')
            ->name('rencana-kegiatan.dokumen-bukti.download');

        Route::post('/rencana-kegiatan/{rencanaKegiatan}/dokumen-bukti/{dokumenBukti}/versi',
            [DokumenBuktiController::class, 'storeRevision']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('dokumenBukti')
            ->name('rencana-kegiatan.dokumen-bukti.revision.store');

        Route::get('/periode-evaluasi/{periode}/ekspor-bukti', EksporBuktiController::class
        )->whereUuid('periode')
            ->name('periode-evaluasi.ekspor-bukti');

        Route::get('/periode-evaluasi/{periode}/ajuan-bukti',
            [AjuanBuktiController::class, 'index']
        )->whereUuid('periode')
            ->name('periode-evaluasi.ajuan-bukti.index');

        Route::put('/rencana-kegiatan/{rencanaKegiatan}/ajuan-bukti/{indikator}',
            [AjuanBuktiController::class, 'update']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('indikator')
            ->name('rencana-kegiatan.ajuan-bukti.update');

        Route::patch('/ajuan-bukti/{ajuanBukti}/verifikasi',
            [AjuanBuktiController::class, 'verify']
        )->whereUuid('ajuanBukti')
            ->name('ajuan-bukti.verify');

        // Metadata statistik sektoral: daftar, detail, simpan, ubah, hapus.
        Route::get('/metadata-kegiatan', [
            MetadataKegiatanController::class,
            'index',
        ])->name('metadata-kegiatan.index');

        Route::post('/metadata-kegiatan', [
            MetadataKegiatanController::class,
            'store',
        ])->name('metadata-kegiatan.store');

        Route::get('/metadata-kegiatan/{metadataKegiatan}', [
            MetadataKegiatanController::class,
            'show',
        ])->whereUuid('metadataKegiatan')
            ->name('metadata-kegiatan.show');

        Route::put('/metadata-kegiatan/{metadataKegiatan}', [
            MetadataKegiatanController::class,
            'update',
        ])->whereUuid('metadataKegiatan')
            ->name('metadata-kegiatan.update');

        Route::delete('/metadata-kegiatan/{metadataKegiatan}', [
            MetadataKegiatanController::class,
            'destroy',
        ])->whereUuid('metadataKegiatan')
            ->name('metadata-kegiatan.destroy');

        Route::patch('/metadata-kegiatan/{metadataKegiatan}/putusan', [
            MetadataKegiatanController::class,
            'putuskan',
        ])->whereUuid('metadataKegiatan')
            ->name('metadata-kegiatan.putuskan');

        Route::patch('/ajuan-bukti/{ajuanBukti}/cabut',
            [AjuanBuktiController::class, 'revoke']
        )->whereUuid('ajuanBukti')
            ->name('ajuan-bukti.revoke');

        Route::put('/rencana-kegiatan/{rencanaKegiatan}/output-diharapkan',
            SyncRencanaKegiatanOutputController::class
        )->whereUuid('rencanaKegiatan')
            ->name('rencana-kegiatan.output.sync');

        Route::post('/rencana-kegiatan/{rencanaKegiatan}/output-diharapkan/{output}/contoh',
            [ContohOutputController::class, 'store']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('output')
            ->name('rencana-kegiatan.output.contoh.store');

        Route::get('/rencana-kegiatan/{rencanaKegiatan}/output-diharapkan/{output}/contoh',
            [ContohOutputController::class, 'show']
        )->whereUuid('rencanaKegiatan')
            ->whereUuid('output')
            ->name('rencana-kegiatan.output.contoh.show');

    });
});
