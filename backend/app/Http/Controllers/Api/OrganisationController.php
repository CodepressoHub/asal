<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\StarterDocuments;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class OrganisationController extends Controller
{
    public function show(Request $request)
    {
        $organisation = $request->user()->organisation;

        return [
            'organisation' => ['id' => $organisation->id, 'name' => $organisation->name, 'slug' => $organisation->slug],
            'usage' => $organisation->usage(),
        ];
    }

    /** Admin-only: add the five sample documents (skips ones already present, respects the plan limit). */
    public function addSampleData(Request $request, StarterDocuments $starter)
    {
        abort_unless($request->user()->isAdmin(), 403);

        $organisation = $request->user()->organisation;
        $missing = count($starter->missing($organisation));

        if ($missing === 0) {
            return ['added' => 0, 'usage' => $organisation->usage()];
        }

        $room = $organisation->limit('documents') - $organisation->documents()->count();

        if ($room < $missing) {
            throw ValidationException::withMessages([
                'documents' => ["Adding the sample data needs room for $missing more documents, but your plan has room for ".max($room, 0).'. Remove a document or upgrade your plan.'],
            ]);
        }

        $added = $starter->addTo($organisation, $request->user());

        return ['added' => $added, 'usage' => $organisation->fresh()->usage()];
    }

    public function members(Request $request)
    {
        abort_unless($request->user()->isAdmin(), 403);

        return ['members' => User::query()
            ->where('organisation_id', $request->user()->organisation_id)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role', 'created_at'])];
    }

    public function addMember(Request $request)
    {
        abort_unless($request->user()->isAdmin(), 403);

        $organisation = $request->user()->organisation;

        if ($organisation->users()->count() >= $organisation->limit('members')) {
            throw ValidationException::withMessages([
                'email' => ['Your plan allows '.$organisation->limit('members').' members. Upgrade to add more.'],
            ]);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['nullable', 'in:admin,user'],
        ]);

        $member = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => $data['role'] ?? 'user',
            'organisation_id' => $organisation->id,
        ]);

        return response()->json(['member' => $member->only('id', 'name', 'email', 'role')], 201);
    }
}
