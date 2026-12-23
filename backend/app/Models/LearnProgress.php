<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LearnProgress extends Model
{
    protected $table = 'learn_progress';

    protected $fillable = ['user_id', 'kind', 'item'];

    /** Everything a learner must finish before a certificate is issued. Keep in sync with frontend/src/content/lessons.js. */
    public const REQUIRED = [
        'lesson' => ['ask-1', 'ask-2', 'docs-1', 'docs-2', 'hist-1', 'pol-1'],
        'task' => ['ask', 'documents', 'history', 'policies'],
    ];
}
