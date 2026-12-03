<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\ErrorLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ErrorLogTest extends TestCase
{
    use RefreshDatabase;

    public function test_error_log_api_does_not_expose_stack_trace_or_server_location(): void
    {
        $admin = User::factory()->create(['role' => UserRole::SUPER_ADMIN_BIDANG]);
        $log = ErrorLog::query()->create([
            'severity' => 'critical',
            'exception_class' => 'RuntimeException',
            'message' => 'Operation failed',
            'path' => 'api/example',
            'method' => 'POST',
            'status_code' => 500,
            'location' => 'C:/private/app/Controller.php:42',
            'stack_trace' => '#0 C:/private/app/Controller.php(42): fail()',
            'created_at' => now('UTC'),
        ]);

        $this->actingAs($admin, 'web')
            ->withSession(['auth.login_at' => now()->timestamp])
            ->getJson('/api/error-logs')
            ->assertOk()
            ->assertJsonPath('data.0.id', $log->id)
            ->assertJsonMissingPath('data.0.stack_trace')
            ->assertJsonMissingPath('data.0.location');
    }
}
