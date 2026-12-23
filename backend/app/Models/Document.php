<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    use HasFactory;

    protected $fillable = [
        'organisation_id',
        'user_id',
        'approved_by',
        'title',
        'original_name',
        'mime_type',
        'path',
        'size',
        'status',
        'is_approved',
        'summary',
        'extracted_text',
        'embeddings',
        'approved_at',
        'approval_requested_at',
    ];

    protected $casts = [
        'embeddings' => 'array',
        'is_approved' => 'boolean',
        'approved_at' => 'datetime',
        'approval_requested_at' => 'datetime',
    ];

    public function owner()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        // Tenant isolation: nobody ever sees another organisation's documents.
        $query->where('organisation_id', $user->organisation_id);

        if ($user->isAdmin()) {
            return $query;
        }

        return $query->where(function (Builder $query) use ($user) {
            $query->where('user_id', $user->id)
                ->orWhere('is_approved', true);
        });
    }
}
