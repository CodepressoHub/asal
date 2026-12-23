<?php

namespace Tests\Feature;

use App\Models\ChatMessage;
use App\Models\Organisation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ChatHistoryTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $email): User
    {
        $organisation = Organisation::create(['name' => 'Agency', 'slug' => 'agency-'.uniqid(), 'plan' => 'team']);

        return User::create([
            'name' => 'Member',
            'email' => $email,
            'password' => 'password',
            'role' => 'user',
            'organisation_id' => $organisation->id,
        ]);
    }

    private function chat(User $user, string $question): ChatMessage
    {
        return ChatMessage::create([
            'user_id' => $user->id,
            'question' => $question,
            'answer' => 'An answer.',
            'citations' => [],
            'document_ids' => [],
            'provider' => 'extractive',
        ]);
    }

    public function test_a_user_can_delete_their_own_questions(): void
    {
        $user = $this->user('one@example.test');
        $keep = $this->chat($user, 'Keep me');
        $gone = $this->chat($user, 'Delete me');
        Sanctum::actingAs($user);

        $this->deleteJson('/api/chats', ['ids' => [$gone->id]])->assertOk()->assertJsonPath('deleted', 1);

        $this->getJson('/api/chats')
            ->assertOk()
            ->assertJsonCount(1, 'chats')
            ->assertJsonPath('chats.0.id', $keep->id);
    }

    public function test_other_users_questions_are_left_alone(): void
    {
        $owner = $this->user('owner@example.test');
        $theirs = $this->chat($owner, 'Not yours');
        Sanctum::actingAs($this->user('other@example.test'));

        $this->deleteJson('/api/chats', ['ids' => [$theirs->id]])->assertOk()->assertJsonPath('deleted', 0);

        $this->assertNotSoftDeleted($theirs);
    }

    public function test_deleted_questions_still_count_toward_the_monthly_quota(): void
    {
        $user = $this->user('quota@example.test');
        $chat = $this->chat($user, 'Counted');
        Sanctum::actingAs($user);

        $this->deleteJson('/api/chats', ['ids' => [$chat->id]])->assertOk();

        $this->assertSame(1, $user->organisation->questionsThisMonth());
    }

    public function test_ids_are_required(): void
    {
        Sanctum::actingAs($this->user('ids@example.test'));

        $this->deleteJson('/api/chats', [])->assertUnprocessable()->assertJsonValidationErrors('ids');
    }
}
