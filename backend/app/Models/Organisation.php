<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Organisation extends Model
{
    protected $fillable = ['name', 'slug', 'plan'];

    public function users()
    {
        return $this->hasMany(User::class);
    }

    public function documents()
    {
        return $this->hasMany(Document::class);
    }

    public function limit(string $key): int
    {
        $plans = config('plans.plans');

        return $plans[$this->plan][$key] ?? $plans[config('plans.default')][$key];
    }

    /** Questions asked by this organisation's members since the start of the current month, deleted ones included. */
    public function questionsThisMonth(): int
    {
        return ChatMessage::withTrashed()
            ->whereIn('user_id', $this->users()->select('id'))
            ->where('created_at', '>=', now()->startOfMonth())
            ->count();
    }

    public function usage(): array
    {
        return [
            'plan' => $this->plan,
            'documents' => ['used' => $this->documents()->count(), 'limit' => $this->limit('documents')],
            'members' => ['used' => $this->users()->count(), 'limit' => $this->limit('members')],
            'questions' => ['used' => $this->questionsThisMonth(), 'limit' => $this->limit('questions_per_month')],
        ];
    }
}
