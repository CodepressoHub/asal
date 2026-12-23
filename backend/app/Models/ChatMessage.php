<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class ChatMessage extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'question',
        'answer',
        'citations',
        'document_ids',
        'provider',
        'tokens_used',
    ];

    protected $casts = [
        'citations' => 'array',
        'document_ids' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
