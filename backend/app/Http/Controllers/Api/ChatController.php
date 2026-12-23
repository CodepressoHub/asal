<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChatMessage;
use App\Models\Document;
use App\Services\AiAnswerService;
use App\Services\DocumentSearchService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ChatController extends Controller
{
    public function index(Request $request)
    {
        return [
            'chats' => ChatMessage::query()
                ->where('user_id', $request->user()->id)
                ->latest()
                ->take(200)
                ->get(),
        ];
    }

    /** Delete questions from your own history. IDs that are not yours are ignored. */
    public function destroy(Request $request)
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'max:200'],
            'ids.*' => ['integer'],
        ]);

        $deleted = ChatMessage::query()
            ->where('user_id', $request->user()->id)
            ->whereIn('id', $data['ids'])
            ->delete();

        return ['deleted' => $deleted];
    }

    public function ask(Request $request, DocumentSearchService $search, AiAnswerService $ai)
    {
        $data = $request->validate([
            'question' => ['required', 'string', 'max:1000'],
            'document_ids' => ['nullable', 'array'],
            // Scoped to the organisation, so validation never reveals whether another tenant's ID exists.
            'document_ids.*' => ['integer', Rule::exists('documents', 'id')->where('organisation_id', $request->user()->organisation_id)],
        ]);

        $organisation = $request->user()->organisation;

        if ($organisation->questionsThisMonth() >= $organisation->limit('questions_per_month')) {
            throw ValidationException::withMessages([
                'question' => ['Your organisation has used all '.$organisation->limit('questions_per_month').' questions for this month. Upgrade your plan to continue.'],
            ]);
        }

        // Answers use approved documents only. A member's own upload is held until an admin approves it.
        $documents = Document::query()
            ->visibleTo($request->user())
            ->where('status', 'ready')
            ->where('is_approved', true)
            ->when(! empty($data['document_ids']), fn ($query) => $query->whereIn('id', $data['document_ids']))
            ->get();

        if ($search->isOverviewQuestion($data['question']) && $documents->count() > 1) {
            throw ValidationException::withMessages([
                'document_ids' => ['Select one document to summarize.'],
            ]);
        }

        $citations = $search->search($data['question'], $documents);
        $answer = $ai->answer($data['question'], $citations);

        $chat = ChatMessage::create([
            'user_id' => $request->user()->id,
            'question' => $data['question'],
            'answer' => $answer['answer'],
            'citations' => $citations,
            'document_ids' => $documents->pluck('id')->values()->all(),
            'provider' => $answer['provider'],
            'tokens_used' => $answer['tokens_used'],
        ]);

        // Nothing found? Offer "did you mean" words taken from the stored documents (not saved with the chat).
        if ($citations === []) {
            $chat->setAttribute('suggestions', $search->suggest($data['question'], $documents));
        }

        return response()->json(['chat' => $chat], 201);
    }
}
