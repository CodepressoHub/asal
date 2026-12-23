<?php

namespace App\Services;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Str;
use PhpOffice\PhpWord\Element\AbstractContainer;
use PhpOffice\PhpWord\Element\Text;
use PhpOffice\PhpWord\Element\TextRun;
use PhpOffice\PhpWord\IOFactory;
use Smalot\PdfParser\Parser;

class DocumentTextExtractor
{
    public function extract(string $path, string $mimeType): string
    {
        $text = match ($mimeType) {
            'application/pdf' => $this->fromPdf($path),
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => $this->fromDocx($path),
            default => $this->fromText($path),
        };

        return $this->normalize($text);
    }

    private function fromPdf(string $path): string
    {
        $pdf = (new Parser)->parseFile($path);
        $pages = [];
        $scannedPages = [];

        foreach ($pdf->getPages() as $index => $page) {
            $number = $index + 1;
            $pages[$number] = trim($page->getText());

            // Scans may have a selectable reference number but no readable body.
            if ($number <= 30 && (blank($pages[$number])
                || (mb_strlen($pages[$number]) < 100 && ! empty($page->getXObjects())))) {
                $scannedPages[] = $number;
            }
        }

        if ($scannedPages !== []) {
            foreach ($this->fromScannedPdf($path, $scannedPages) as $number => $text) {
                if (mb_strlen($text) > mb_strlen($pages[$number])) {
                    $pages[$number] = $text;
                }
            }
        }

        return collect($pages)
            ->filter(fn (string $text) => filled($text))
            ->map(fn (string $text, int $number) => '[[PAGE:'.$number."]]\n".$text)
            ->implode("\n\n");
    }

    private function fromScannedPdf(string $path, array $pages): array
    {
        $directory = sys_get_temp_dir().DIRECTORY_SEPARATOR.'asal-ocr-'.Str::uuid();
        File::ensureDirectoryExists($directory);
        $prefix = $directory.DIRECTORY_SEPARATOR.'page';

        try {
            $render = Process::timeout(120)->run([
                config('services.ocr.pdftoppm', 'pdftoppm'),
                '-png',
                '-r',
                '180',
                '-f',
                (string) min($pages),
                '-l',
                (string) max($pages),
                $path,
                $prefix,
            ]);

            $render->throw();

            $images = collect(File::glob($prefix.'-*.png'))
                ->keyBy(function (string $image) {
                    preg_match('/-(\d+)\.png$/', $image, $match);

                    return (int) $match[1];
                });

            return collect($pages)
                ->mapWithKeys(function (int $number) use ($images) {
                    if (! $images->has($number)) {
                        throw new \RuntimeException('PDF rendering did not produce page '.$number.'.');
                    }

                    $ocr = Process::timeout(60)->env(array_filter([
                        'TESSDATA_PREFIX' => config('services.ocr.tessdata_prefix'),
                    ]))->run([
                        config('services.ocr.tesseract', 'tesseract'),
                        $images[$number],
                        'stdout',
                        '-l',
                        'ind+eng',
                        '--psm',
                        '6',
                    ]);

                    $ocr->throw();

                    return [$number => trim($ocr->output())];
                })
                ->all();
        } finally {
            File::deleteDirectory($directory);
        }
    }

    private function fromDocx(string $path): string
    {
        $document = IOFactory::load($path, 'Word2007');
        $lines = [];

        foreach ($document->getSections() as $section) {
            $lines = array_merge($lines, $this->collectText($section));
        }

        return trim(implode("\n", array_filter($lines)));
    }

    private function collectText(AbstractContainer $container): array
    {
        $lines = [];

        foreach ($container->getElements() as $element) {
            if ($element instanceof Text) {
                $lines[] = $element->getText();
            }

            if ($element instanceof TextRun || $element instanceof AbstractContainer) {
                $lines = array_merge($lines, $this->collectText($element));
            }
        }

        return $lines;
    }

    private function fromText(string $path): string
    {
        return trim(file_get_contents($path) ?: '');
    }

    private function normalize(string $text): string
    {
        $text = mb_scrub($text, 'UTF-8');
        $text = preg_replace('/[^\P{C}\n\r\t]+/u', ' ', $text) ?? '';

        return trim(str_replace("\0", '', $text));
    }
}
