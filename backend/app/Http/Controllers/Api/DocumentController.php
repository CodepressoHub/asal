<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Services\DocumentTextExtractor;
use App\Services\EmbeddingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class DocumentController extends Controller
{
    public function index(Request $request)
    {
        $documents = Document::query()
            ->with('owner:id,name,email,role')
            ->visibleTo($request->user())
            ->latest()
            ->get()
            ->map(fn (Document $document) => $this->resource($document));

        return ['documents' => $documents];
    }

    public function store(Request $request, DocumentTextExtractor $extractor)
    {
        $data = $request->validate([
            'document' => ['required', 'file', 'max:10240', 'mimes:pdf,docx,txt'],
            'title' => ['nullable', 'string', 'max:255'],
        ]);

        $organisation = $request->user()->organisation;

        if ($organisation->documents()->count() >= $organisation->limit('documents')) {
            throw ValidationException::withMessages([
                'document' => ['Your plan allows '.$organisation->limit('documents').' documents. Remove one or upgrade your plan.'],
            ]);
        }

        $file = $data['document'];
        $path = $file->store('documents');
        $absolutePath = Storage::disk('local')->path($path);
        $mimeType = $file->getMimeType() ?: 'text/plain';

        $document = Document::create([
            'organisation_id' => $organisation->id,
            'user_id' => $request->user()->id,
            'title' => ($data['title'] ?? null) ?: pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME),
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $mimeType,
            'path' => $path,
            'size' => $file->getSize(),
            'status' => 'processing',
            'is_approved' => $request->user()->isAdmin(),
            'approved_by' => $request->user()->isAdmin() ? $request->user()->id : null,
            'approved_at' => $request->user()->isAdmin() ? now() : null,
        ]);

        $this->extractText($document, $extractor, $absolutePath, $mimeType);
        $this->submitForApproval($document->fresh());

        return response()->json(['document' => $this->resource($document->fresh('owner'))], 201);
    }

    public function show(Request $request, Document $document)
    {
        $this->sameTenant($request, $document);
        abort_unless($this->canAccess($request, $document), 403);

        return ['document' => $this->resource($document->load('owner'), true)];
    }

    public function file(Request $request, Document $document)
    {
        $this->sameTenant($request, $document);
        abort_unless($this->canAccess($request, $document), 403);

        return Storage::disk('local')->download(
            $document->path,
            $document->original_name,
            ['Content-Type' => $document->mime_type],
        );
    }

    public function approval(Request $request, Document $document)
    {
        $this->sameTenant($request, $document);
        abort_unless($request->user()->isAdmin(), 403);

        $data = $request->validate([
            'is_approved' => ['required', 'boolean'],
        ]);

        $document->update([
            'is_approved' => $data['is_approved'],
            'approved_by' => $data['is_approved'] ? $request->user()->id : null,
            'approved_at' => $data['is_approved'] ? now() : null,
            'approval_requested_at' => null, // the request is answered either way
        ]);

        return ['document' => $this->resource($document->fresh('owner'))];
    }

    /** The owner asks an admin to approve a document. Only admins can actually approve it. */
    public function requestApproval(Request $request, Document $document)
    {
        $this->sameTenant($request, $document);
        abort_unless($document->user_id === $request->user()->id, 403);

        if ($document->is_approved) {
            throw ValidationException::withMessages(['document' => ['This document is already approved.']]);
        }

        if ($document->status !== 'ready') {
            throw ValidationException::withMessages(['document' => ['Wait until the document has been read, then request approval.']]);
        }

        $document->update(['approval_requested_at' => $document->approval_requested_at ?? now()]);

        return ['document' => $this->resource($document->fresh('owner'))];
    }

    public function reprocess(Request $request, Document $document, DocumentTextExtractor $extractor)
    {
        $this->sameTenant($request, $document);
        abort_unless($request->user()->isAdmin() || $document->user_id === $request->user()->id, 403);

        $document->update(['status' => 'processing']);
        $this->extractText(
            $document,
            $extractor,
            Storage::disk('local')->path($document->path),
            $document->mime_type,
        );
        $this->submitForApproval($document->fresh());

        return ['document' => $this->resource($document->fresh('owner'))];
    }

    public function destroy(Request $request, Document $document)
    {
        $this->sameTenant($request, $document);
        abort_unless($request->user()->isAdmin() || $document->user_id === $request->user()->id, 403);

        Storage::disk('local')->delete($document->path);
        $document->delete();

        return response()->noContent();
    }

    /** Other organisations' documents do not exist as far as this user is concerned. */
    /*
      A member's upload is held until an admin approves it. Once it has been read,
      it goes straight into the admin's queue, without the member having to ask.
    */
    private function submitForApproval(Document $document): void
    {
        if (! $document->is_approved && $document->status === 'ready' && ! $document->approval_requested_at) {
            $document->update(['approval_requested_at' => now()]);
        }
    }

    private function sameTenant(Request $request, Document $document): void
    {
        abort_unless($document->organisation_id === $request->user()->organisation_id, 404);
    }

    private function canAccess(Request $request, Document $document): bool
    {
        return $request->user()->isAdmin()
            || $document->user_id === $request->user()->id
            || $document->is_approved;
    }

    private function resource(Document $document, bool $includeText = false): array
    {
        return [
            'id' => $document->id,
            'title' => $document->title,
            'original_name' => $document->original_name,
            'mime_type' => $document->mime_type,
            'size' => $document->size,
            'status' => $document->status,
            'is_approved' => $document->is_approved,
            'approval_requested_at' => $document->approval_requested_at,
            'approved_at' => $document->approved_at,
            'summary' => $document->summary,
            'owner' => $document->owner,
            'created_at' => $document->created_at,
            'extracted_text' => $includeText ? $document->extracted_text : null,
        ];
    }

    private function extractText(
        Document $document,
        DocumentTextExtractor $extractor,
        string $absolutePath,
        string $mimeType,
    ): void {
        try {
            $text = trim($extractor->extract($absolutePath, $mimeType));
            $document->update([
                'status' => filled($text) ? 'ready' : 'needs_review',
                'extracted_text' => $text ?: null,
                'summary' => filled($text)
                    ? Str::limit(trim(preg_replace('/\s+/', ' ', $text)), 260)
                    : 'No readable text was extracted. Retry extraction or upload a clearer PDF, DOCX, or TXT file.',
                'embeddings' => null,
            ]);

            if (filled($text)) {
                app(EmbeddingService::class)->index($document->fresh());
            }
        } catch (\Throwable $exception) {
            report($exception);
            $document->update([
                'status' => 'failed',
                'summary' => 'Text extraction failed. Retry extraction or upload the document again.',
            ]);
        }
    }
}
