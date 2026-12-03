<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\EnsurePasswordIsCurrent;
use App\Models\ErrorLog;
use App\Models\User;
use App\Enums\UserRole;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        $middleware->alias([
            'active' => EnsureUserIsActive::class,
            'password.current' => EnsurePasswordIsCurrent::class,
        ]);
    })

    ->withExceptions(function (Exceptions $exceptions): void {
        // Panggilan API yang belum login harus dijawab 401 JSON, bukan dialihkan ke
        // /login (route web) yang sekarang menyajikan SPA.
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->report(function (Throwable $exception): void {
            try {
                $error = ErrorLog::capture($exception);
                $admins = User::query()
                    ->where('role', UserRole::SUPER_ADMIN_BIDANG->value)
                    ->where('status_aktif', true)
                    ->whereNotNull('email')
                    ->pluck('email');

                foreach ($admins as $email) {
                    Mail::raw(
                        "Severity: {$error->severity}\nException: {$error->exception_class}\nPesan: {$error->message}\nLokasi: {$error->location}\nWaktu: {$error->created_at}",
                        fn ($message) => $message->to($email)->subject("[EPSS] Error aplikasi ({$error->severity})"),
                    );
                }
            } catch (Throwable $reportingFailure) {
                Log::error('Gagal menyimpan atau mengirim notifikasi error aplikasi.', [
                    'exception' => $exception::class,
                    'reporting_failure' => $reportingFailure::class,
                ]);
            }
        });
    })->create();
