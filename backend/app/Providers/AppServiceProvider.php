<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Sign-in and signup: slow down password guessing and bulk account creation.
        RateLimiter::for('auth', fn (Request $request) => [
            Limit::perMinute(10)->by('auth-email:'.Str::lower((string) $request->input('email')).'|'.$request->ip()),
            Limit::perMinute(30)->by('auth-ip:'.$request->ip()),
        ]);

        // Questions can call a paid model; uploads and retries run extraction and OCR.
        RateLimiter::for('questions', fn (Request $request) => config('demo.enabled')
            ? Limit::perMinute((int) config('demo.questions_per_minute'))->by('questions-ip:'.$request->ip())
            : Limit::perMinute(30)->by('questions:'.$request->user()->id));
        RateLimiter::for('uploads', fn (Request $request) => Limit::perMinute(20)->by('uploads:'.$request->user()->id));

        // Public certificate lookup: slow down code guessing.
        RateLimiter::for('lookup', fn (Request $request) => Limit::perMinute(30)->by('lookup:'.$request->ip()));
    }
}
