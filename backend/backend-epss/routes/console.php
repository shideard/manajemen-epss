<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Audit log disimpan 24 bulan, error log 90 hari; keduanya dipangkas oleh model:prune.
// Butuh cron `* * * * * cd <app> && php artisan schedule:run` di server.
Schedule::command('model:prune')->daily();

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
