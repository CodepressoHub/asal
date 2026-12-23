<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\Organisation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_repeated_sign_in_attempts_are_throttled(): void
    {
        $credentials = ['email' => 'nobody@example.test', 'password' => 'wrong-password'];

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/login', $credentials)->assertStatus(422);
        }

        $this->postJson('/api/login', $credentials)->assertStatus(429);
    }

    public function test_expired_tokens_are_rejected(): void
    {
        $token = $this->admin('one')->createToken('asal')->plainTextToken;

        $this->travel(config('sanctum.expiration') + 1)->minutes();

        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_question_validation_does_not_reveal_other_tenants_documents(): void
    {
        $owner = $this->admin('one');
        $document = Document::create([
            'organisation_id' => $owner->organisation_id,
            'user_id' => $owner->id,
            'title' => 'Private',
            'original_name' => 'private.txt',
            'mime_type' => 'text/plain',
            'path' => 'documents/private.txt',
            'size' => 10,
            'status' => 'ready',
        ]);

        Sanctum::actingAs($this->admin('two'));

        // An existing ID from another organisation must look exactly like a missing one.
        foreach ([$document->id, 999999] as $id) {
            $this->postJson('/api/questions', ['question' => 'What is inside?', 'document_ids' => [$id]])
                ->assertStatus(422)
                ->assertJsonValidationErrors('document_ids.0');
        }
    }

    public function test_cors_does_not_allow_a_foreign_origin(): void
    {
        $response = $this->options('/api/login', [], [
            'Origin' => 'https://evil.example',
            'Access-Control-Request-Method' => 'POST',
        ]);

        $this->assertNotContains($response->headers->get('Access-Control-Allow-Origin'), ['*', 'https://evil.example']);
    }

    private function admin(string $slug): User
    {
        $organisation = Organisation::create(['name' => $slug, 'slug' => $slug, 'plan' => 'free']);

        return User::factory()->create(['organisation_id' => $organisation->id, 'role' => 'admin']);
    }
}
