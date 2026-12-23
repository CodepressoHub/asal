<?php

namespace Tests\Feature;

use App\Services\AiAnswerService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BenchmarkTest extends TestCase
{
    public function test_benchmark_reports_keyword_results_and_skips_hybrid_when_off(): void
    {
        config(['services.embeddings.enabled' => false]);

        $this->artisan('asal:benchmark')
            ->expectsOutputToContain('Hybrid skipped')
            ->assertSuccessful();
    }

    public function test_benchmark_does_not_publish_hybrid_scores_when_the_service_fails(): void
    {
        config(['services.embeddings.enabled' => true]);
        Http::fake(['*' => Http::response([], 500)]);

        $this->artisan('asal:benchmark')
            ->expectsOutputToContain('did not answer every request')
            ->assertSuccessful();
    }

    public function test_an_unreachable_ai_service_falls_back_to_a_local_answer(): void
    {
        config(['services.openai.key' => 'test-key']);
        Http::fake(fn () => throw new ConnectionException('timed out'));

        $answer = app(AiAnswerService::class)->answer('cuti', [
            ['document_title' => 'Surat', 'chunk' => 'Cuti diberikan kepada pegawai.'],
        ]);

        $this->assertSame('local', $answer['provider']);
        $this->assertStringContainsString('The AI request failed', $answer['answer']);
    }
}
