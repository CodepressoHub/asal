<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** In demo mode, refuse requests that would change shared data. */
class BlockInDemo
{
    public function handle(Request $request, Closure $next)
    {
        if (config('demo.enabled')) {
            return response()->json([
                'code' => 'demo_read_only',
                'message' => 'This is a read-only demo. Run Asal yourself to use this feature.',
            ], 403);
        }

        return $next($request);
    }
}
