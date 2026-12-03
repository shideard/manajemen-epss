<?php

use App\Http\Controllers\Auth\CaptchaController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\StatusController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/belajar/status', [StatusController::class, 'show'])->name('belajar.status');
// name untuk memberikan nama internal pada route

Route::post('/login', [LoginController::class, 'store'])->name('login');

Route::post('/logout', [LogoutController::class, 'destroy'])->middleware('auth:web')->name('logout');
// auth:web untuk memastikan user sudah login sebelum logout

Route::get('/captcha', [CaptchaController::class, 'show'])
    ->middleware('throttle:20,1')
    ->name('captcha.show');

// Sajikan frontend hasil `npm run build` (frontend/dist) langsung dari Laravel,
// untuk demo tanpa server Vite. Letakkan di bawah semua rute web lain karena
// pola `{rute?}` menangkap semua URL.
//
// `public/spa.html` TIDAK ikut di repository. Dari folder `frontend`, jalankan
// `npm run build:laravel` untuk menyalin hasil build ke `public/spa.html` dan
// `public/assets/`. Bila berkas itu belum ada, kembalikan 404 yang jelas alih-alih
// menggantung, supaya pengembangan normal (Vite di :5173) tidak terganggu.
Route::get('/{rute?}', function (string $rute = '') {
    $terlarang = ['api', 'sanctum', 'storage', 'up', 'spa.html', 'build', 'hot'];
    foreach ($terlarang as $awalan) {
        if (str_starts_with($rute, $awalan)) {
            abort(404);
        }
    }
    if ($rute !== '' && (is_file(public_path($rute)) || is_dir(public_path($rute)))) {
        abort(404);
    }

    $spa = public_path('spa.html');
    if (! is_file($spa)) {
        // Tanpa hasil build, alamat akar tetap menampilkan halaman sambutan
        // Laravel (berguna untuk cek server hidup); alamat lain 404.
        if ($rute === '') {
            return view('welcome');
        }

        abort(404, 'Frontend belum dibangun. Dari folder frontend jalankan `npm run build:laravel`.');
    }

    return response()->file($spa);
})->where('rute', '.*');
