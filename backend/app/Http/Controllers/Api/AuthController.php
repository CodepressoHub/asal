<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organisation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'organisation' => ['required', 'string', 'max:255'],
        ]);

        // Self-service signup: a new organisation, with the signer as its first admin.
        $user = DB::transaction(function () use ($data) {
            $organisation = Organisation::create([
                'name' => $data['organisation'],
                'slug' => Str::slug($data['organisation']).'-'.Str::lower(Str::random(5)),
                'plan' => config('plans.default'),
            ]);

            return User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => 'admin',
                'organisation_id' => $organisation->id,
            ]);
        });

        return response()->json([
            'user' => $user->load('organisation:id,name'),
            'token' => $user->createToken('asal')->plainTextToken,
        ], 201);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        return [
            'user' => $user->load('organisation:id,name'),
            'token' => $user->createToken('asal')->plainTextToken,
        ];
    }

    /* Guest sign-in for the public demo: the seeded demo user, only when DEMO_MODE is on. */
    public function demo()
    {
        abort_unless(config('demo.enabled'), 404);

        $user = User::where('email', config('demo.guest_email'))->first();
        abort_unless($user, 404);

        return [
            'user' => $user->load('organisation:id,name'),
            'token' => $user->createToken('asal-demo')->plainTextToken,
        ];
    }

    public function me(Request $request)
    {
        return ['user' => $request->user()->load('organisation:id,name')];
    }

    /* Users edit their own name, email and password. A new password needs the current one. */
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'required', 'string', 'min:8', 'confirmed'],
            'current_password' => ['required_with:password', 'nullable', 'string'],
        ]);

        if (isset($data['password']) && ! Hash::check($data['current_password'] ?? '', $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $user->fill(collect($data)->only(['name', 'email', 'password'])->all())->save();

        return ['user' => $user->fresh()->load('organisation:id,name')];
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->noContent();
    }
}
