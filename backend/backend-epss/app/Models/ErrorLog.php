<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class ErrorLog extends Model
{
    use HasUuids;
    use MassPrunable;

    public $timestamps = false;

    protected $fillable = [
        'severity', 'exception_class', 'message', 'path', 'method',
        'status_code', 'location', 'stack_trace', 'created_at',
    ];

    protected function casts(): array
    {
        return ['created_at' => 'immutable_datetime'];
    }

    // Error operasional disimpan 90 hari; dipangkas harian oleh `model:prune`.
    public function prunable(): Builder
    {
        return static::query()->where('created_at', '<', now('UTC')->subDays(90));
    }

    public static function capture(Throwable $exception): self
    {
        $status = $exception instanceof HttpExceptionInterface ? $exception->getStatusCode() : null;
        $severity = $status >= 500 || $status === null
            ? 'critical'
            : ($status >= 400 ? 'warning' : 'info');
        $request = app()->bound('request') ? request() : null;

        return self::query()->create([
            'severity' => $severity,
            'exception_class' => $exception::class,
            'message' => Str::limit($exception->getMessage(), 5000, ''),
            'path' => $request?->path(),
            'method' => $request?->method(),
            'status_code' => $status,
            'location' => $exception->getFile().':'.$exception->getLine(),
            'stack_trace' => Str::limit($exception->getTraceAsString(), 30000, ''),
            'created_at' => now('UTC'),
        ]);
    }
}
