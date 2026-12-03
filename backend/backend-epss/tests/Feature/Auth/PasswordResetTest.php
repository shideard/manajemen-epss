<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_sends_link_only_to_verified_accounts(): void
    {
        Notification::fake();
        $verified = User::factory()->create();
        $unverified = User::factory()->unverified()->create();

        $this->postJson('/api/password/forgot', ['email' => $verified->email])->assertOk();
        $this->postJson('/api/password/forgot', ['email' => $unverified->email])->assertOk();

        Notification::assertSentTo($verified, ResetPassword::class);
        Notification::assertNotSentTo($unverified, ResetPassword::class);
    }

    public function test_invalid_reset_token_does_not_change_password(): void
    {
        $user = User::factory()->create(['password' => 'old-password']);

        $this->postJson('/api/password/reset', [
            'token' => 'invalid-token',
            'email' => $user->email,
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])->assertUnprocessable();

        $this->assertTrue(Hash::check('old-password', $user->fresh()->password));
    }

    public function test_valid_reset_token_changes_password_and_clears_forced_change_flag(): void
    {
        $user = User::factory()->create([
            'password' => 'old-password',
            'must_change_password' => true,
        ]);
        $token = Password::createToken($user);

        $this->postJson('/api/password/reset', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'NewPassword123!',
            'password_confirmation' => 'NewPassword123!',
        ])->assertOk();

        $user->refresh();
        $this->assertTrue(Hash::check('NewPassword123!', $user->password));
        $this->assertFalse($user->must_change_password);
        $this->assertNotNull($user->password_changed_at);
    }
}
