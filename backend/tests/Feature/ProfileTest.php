<?php

namespace Tests\Feature;

use App\Models\Organisation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    private function member(string $email = 'aina@example.test'): User
    {
        $organisation = Organisation::create(['name' => 'Agency', 'slug' => 'agency-'.uniqid(), 'plan' => 'team']);

        return User::create([
            'name' => 'Aina',
            'email' => $email,
            'password' => 'old-password',
            'role' => 'user',
            'organisation_id' => $organisation->id,
        ]);
    }

    public function test_a_user_can_change_their_name_and_email(): void
    {
        Sanctum::actingAs($this->member());

        $this->patchJson('/api/me', ['name' => 'Aina Rahman', 'email' => 'aina.rahman@example.test'])
            ->assertOk()
            ->assertJsonPath('user.name', 'Aina Rahman')
            ->assertJsonPath('user.email', 'aina.rahman@example.test');
    }

    public function test_email_must_stay_unique(): void
    {
        $this->member('taken@example.test');
        Sanctum::actingAs($this->member());

        $this->patchJson('/api/me', ['email' => 'taken@example.test'])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_a_new_password_needs_the_current_one(): void
    {
        $user = $this->member();
        Sanctum::actingAs($user);

        $this->patchJson('/api/me', [
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
            'current_password' => 'wrong',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->patchJson('/api/me', [
            'password' => 'new-password-1',
            'password_confirmation' => 'new-password-1',
            'current_password' => 'old-password',
        ])->assertOk();

        $this->assertTrue(Hash::check('new-password-1', $user->fresh()->password));
    }

    public function test_role_and_organisation_cannot_be_changed_here(): void
    {
        $user = $this->member();
        Sanctum::actingAs($user);

        $this->patchJson('/api/me', ['name' => 'Aina', 'role' => 'admin', 'organisation_id' => 999])->assertOk();

        $this->assertSame('user', $user->fresh()->role);
        $this->assertNotSame(999, $user->fresh()->organisation_id);
    }
}
