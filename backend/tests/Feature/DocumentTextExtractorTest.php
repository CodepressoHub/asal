<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Services\DocumentSearchService;
use App\Services\DocumentTextExtractor;
use Illuminate\Process\Exceptions\ProcessFailedException;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentTextExtractorTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config(['services.ocr' => [
            'pdftoppm' => 'pdftoppm',
            'tesseract' => 'tesseract',
            'tessdata_prefix' => null,
        ]]);
    }

    public function test_sparse_scanned_pages_are_read_even_when_other_pages_have_text(): void
    {
        $nativeText = str_repeat('This page already contains readable text. ', 4);
        $pages = array_fill(0, 12, $nativeText);
        $pages[1] = 'CLM-10/26-0283897';
        $pages[9] = '';
        $pages[11] = '';
        $path = $this->pdf($pages, [2]);

        $this->fakeOcr([
            2 => 'ARAHAN BERTUGAS sebagai pasukan dan urus setia bagi bengkel.',
            10 => 'Maklumat pada halaman sepuluh.',
            12 => '',
        ]);

        $text = app(DocumentTextExtractor::class)->extract($path, 'application/pdf');

        $this->assertStringContainsString("[[PAGE:1]]\n".trim($nativeText), $text);
        $this->assertStringContainsString("[[PAGE:2]]\nARAHAN BERTUGAS", $text);
        $this->assertStringContainsString("[[PAGE:10]]\nMaklumat", $text);
        $this->assertStringNotContainsString('[[PAGE:12]]', $text);
        Process::assertRanTimes(fn ($process) => $process->command[0] === 'tesseract', 3);

        $document = new Document(['title' => 'Arahan', 'extracted_text' => $text]);
        $citations = app(DocumentSearchService::class)->search('arahan bertugas', collect([$document]));

        $this->assertNotEmpty($citations);
        $this->assertSame(2, $citations[0]['page']);
    }

    public function test_short_text_only_pdf_does_not_need_ocr(): void
    {
        Process::fake();

        $text = app(DocumentTextExtractor::class)->extract($this->pdf(['Short readable note.']), 'application/pdf');

        $this->assertSame("[[PAGE:1]]\nShort readable note.", $text);
        Process::assertNothingRan();
    }

    public function test_empty_ocr_does_not_return_page_markers_as_readable_text(): void
    {
        $this->fakeOcr([1 => '']);

        $this->assertSame('', app(DocumentTextExtractor::class)->extract($this->pdf(['']), 'application/pdf'));
    }

    public function test_render_failure_is_not_silently_treated_as_success(): void
    {
        Process::fake(fn () => Process::result(errorOutput: 'pdftoppm unavailable', exitCode: 1));

        $this->expectException(ProcessFailedException::class);

        app(DocumentTextExtractor::class)->extract($this->pdf(['CLM-123'], [1]), 'application/pdf');
    }

    public function test_ocr_failure_is_not_silently_treated_as_success(): void
    {
        $this->fakeOcr([1 => ''], failOcr: true);

        $this->expectException(ProcessFailedException::class);

        app(DocumentTextExtractor::class)->extract($this->pdf(['CLM-123'], [1]), 'application/pdf');
    }

    public function test_custom_ocr_paths_and_language_directory_are_used(): void
    {
        config(['services.ocr' => [
            'pdftoppm' => 'C:/OCR Tools/pdftoppm.exe',
            'tesseract' => 'C:/OCR Tools/tesseract.exe',
            'tessdata_prefix' => 'C:/OCR Tools/tessdata',
        ]]);
        $this->fakeOcr([1 => 'ARAHAN BERTUGAS sebagai pasukan.']);

        $text = app(DocumentTextExtractor::class)->extract($this->pdf(['']), 'application/pdf');

        $this->assertStringContainsString('ARAHAN BERTUGAS', $text);
        Process::assertRan(fn ($process) => $process->command[0] === 'C:/OCR Tools/tesseract.exe'
            && $process->environment['TESSDATA_PREFIX'] === 'C:/OCR Tools/tessdata');
    }

    private function fakeOcr(array $pages, bool $failOcr = false): void
    {
        Process::fake(function ($process) use ($pages, $failOcr) {
            if ($process->command[0] === config('services.ocr.pdftoppm')) {
                $prefix = $process->command[array_key_last($process->command)];
                foreach ($pages as $number => $text) {
                    touch($prefix.'-'.$number.'.png');
                }

                return Process::result();
            }

            preg_match('/-(\d+)\.png$/', $process->command[1], $match);

            return Process::result(output: $pages[(int) $match[1]], exitCode: $failOcr ? 1 : 0);
        });
    }

    private function pdf(array $pages, array $imagePages = []): string
    {
        Storage::fake('local');
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '',
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
            "<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length 1 >>\nstream\nx\nendstream",
        ];
        $kids = [];

        foreach ($pages as $index => $text) {
            $pageId = count($objects) + 1;
            $contentId = $pageId + 1;
            $kids[] = $pageId.' 0 R';
            $image = in_array($index + 1, $imagePages, true) ? '/XObject << /Im1 4 0 R >>' : '';
            $objects[] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> '.$image.' >> /Contents '.$contentId.' 0 R >>';
            $content = 'BT /F1 12 Tf 40 700 Td ('.str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $text).') Tj ET';
            $objects[] = '<< /Length '.strlen($content).">>\nstream\n".$content."\nendstream";
        }

        $objects[1] = '<< /Type /Pages /Count '.count($pages).' /Kids ['.implode(' ', $kids).'] >>';
        $pdf = "%PDF-1.4\n";
        $offsets = [0];
        foreach ($objects as $index => $object) {
            $offsets[] = strlen($pdf);
            $pdf .= ($index + 1)." 0 obj\n".$object."\nendobj\n";
        }
        $xref = strlen($pdf);
        $pdf .= 'xref'."\n0 ".count($offsets)."\n0000000000 65535 f \n";
        foreach (array_slice($offsets, 1) as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }
        $pdf .= 'trailer << /Size '.count($offsets).' /Root 1 0 R >>'."\nstartxref\n".$xref."\n%%EOF";
        Storage::disk('local')->put('fixture.pdf', $pdf);

        return Storage::disk('local')->path('fixture.pdf');
    }
}
