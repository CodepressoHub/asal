<?php

namespace Tests\Feature;

use App\Models\LearnProgress;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LearnCertificateTest extends TestCase
{
    use RefreshDatabase;

    private function finishEverything(string $token): void
    {
        foreach (LearnProgress::REQUIRED as $kind => $items) {
            foreach ($items as $item) {
                $this->withToken($token)->postJson('/api/learn/complete', ['kind' => $kind, 'item' => $item])->assertOk();
            }
        }
    }

    public function test_certificate_is_refused_until_everything_is_done(): void
    {
        $token = User::factory()->create()->createToken('test')->plainTextToken;

        $this->withToken($token)->postJson('/api/learn/complete', ['kind' => 'lesson', 'item' => 'ask-1'])->assertOk();

        $this->withToken($token)->postJson('/api/learn/certificate')->assertUnprocessable();
    }

    public function test_unknown_items_are_rejected(): void
    {
        $token = User::factory()->create()->createToken('test')->plainTextToken;

        $this->withToken($token)->postJson('/api/learn/complete', ['kind' => 'lesson', 'item' => 'nope'])->assertUnprocessable();
    }

    public function test_certificate_is_issued_once_and_can_be_verified_publicly(): void
    {
        $user = User::factory()->create(['name' => 'Aisyah Rahman']);
        $token = $user->createToken('test')->plainTextToken;
        $this->finishEverything($token);

        $first = $this->withToken($token)->postJson('/api/learn/certificate')->assertOk()->json('certificate');
        $second = $this->withToken($token)->postJson('/api/learn/certificate')->assertOk()->json('certificate');

        $this->assertSame($first['code'], $second['code']);

        $this->getJson('/api/certificates/'.$first['code'])
            ->assertOk()
            ->assertJson(['valid' => true, 'name' => 'Aisyah Rahman']);
        $this->getJson('/api/certificates/ASAL-FAKE')->assertNotFound();
    }
}
