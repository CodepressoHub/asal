<?php

namespace App\Services;

use App\Models\Document;
use App\Models\Organisation;
use App\Models\User;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Five sample circulars and press releases from a fictional agency (database/seeders/data).
 * Never added automatically in production: an admin chooses to add them.
 */
class StarterDocuments
{
    /** @return array<int, array{file: string, title: string, text: string}> */
    public function all(): array
    {
        return require database_path('seeders/data/starter.php');
    }

    /** Sample documents this organisation does not have yet. */
    public function missing(Organisation $organisation): array
    {
        $have = Document::where('organisation_id', $organisation->id)->pluck('original_name')->all();

        return array_values(array_filter($this->all(), fn (array $item) => ! in_array($item['file'], $have, true)));
    }

    /** Add the missing sample documents as approved, ready documents. Returns how many were added. */
    public function addTo(Organisation $organisation, User $owner): int
    {
        $added = 0;

        foreach ($this->missing($organisation) as $item) {
            $source = database_path('seeders/data/'.$item['file']);
            $path = 'documents/'.Str::random(20).'.pdf';
            Storage::disk('local')->put($path, file_get_contents($source));
            $text = trim($item['text']);

            $document = Document::create([
                'organisation_id' => $organisation->id,
                'user_id' => $owner->id,
                'approved_by' => $owner->id,
                'title' => $item['title'],
                'original_name' => $item['file'],
                'mime_type' => 'application/pdf',
                'path' => $path,
                'size' => filesize($source),
                'status' => 'ready',
                'is_approved' => true,
                'approved_at' => now(),
                'extracted_text' => $text,
                'summary' => Str::limit(trim(preg_replace('/\s+/', ' ', preg_replace('/\[\[PAGE:\d+]]/', '', $text))), 260),
            ]);

            app(EmbeddingService::class)->index($document); // no-op unless EMBEDDINGS_ENABLED
            $added++;
        }

        return $added;
    }
}
