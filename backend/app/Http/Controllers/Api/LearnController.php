<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use App\Models\LearnProgress;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LearnController extends Controller
{
    public function show(Request $request)
    {
        return $this->state($request);
    }

    public function complete(Request $request)
    {
        $data = $request->validate([
            'kind' => ['required', 'in:lesson,task'],
            'item' => ['required', 'string', 'max:40'],
        ]);

        if (! in_array($data['item'], LearnProgress::REQUIRED[$data['kind']], true)) {
            throw ValidationException::withMessages(['item' => 'Unknown lesson or task.']);
        }

        LearnProgress::firstOrCreate(['user_id' => $request->user()->id] + $data);

        return $this->state($request);
    }

    public function certificate(Request $request)
    {
        $done = $this->completed($request);

        foreach (LearnProgress::REQUIRED as $kind => $items) {
            if (array_diff($items, $done[$kind] ?? [])) {
                throw ValidationException::withMessages(['certificate' => 'Finish every lesson and practice task first.']);
            }
        }

        Certificate::firstOrCreate(
            ['user_id' => $request->user()->id],
            ['code' => 'ASAL-'.strtoupper(Str::random(10)), 'issued_at' => now()],
        );

        return $this->state($request);
    }

    /** Public: anyone holding a certificate code can check it. */
    public function verify(string $code)
    {
        $certificate = Certificate::with('user')->where('code', $code)->first();

        if (! $certificate) {
            return response()->json(['valid' => false], 404);
        }

        return [
            'valid' => true,
            'code' => $certificate->code,
            'name' => $certificate->user->name,
            'issued_at' => $certificate->issued_at,
        ];
    }

    private function completed(Request $request): array
    {
        return LearnProgress::where('user_id', $request->user()->id)
            ->get()
            ->groupBy('kind')
            ->map(fn ($rows) => $rows->pluck('item')->all())
            ->all();
    }

    private function state(Request $request): array
    {
        $certificate = Certificate::where('user_id', $request->user()->id)->first();

        return [
            'lessons' => $this->completed($request)['lesson'] ?? [],
            'tasks' => $this->completed($request)['task'] ?? [],
            'certificate' => $certificate ? [
                'code' => $certificate->code,
                'name' => $request->user()->name,
                'issued_at' => $certificate->issued_at,
            ] : null,
        ];
    }
}
