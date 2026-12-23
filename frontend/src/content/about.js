/*
  Copy for the public pages (Home extras, About, Get to know) in English (en) and
  Malay (ms). Kept short on purpose: this is a proof of concept. Keep both objects
  the same shape. Every claim here must match what the code does today.
*/
export const REPO_URL = 'https://github.com/CodepressoHub/asal'

export const STACK = [
  ['AI', ['RAG', 'Hybrid search', 'bge-m3 embeddings', 'OpenAI-compatible API']],
  ['Backend', ['Laravel 12', 'PHP 8.4', 'MySQL']],
  ['Frontend', ['React 19', 'Vite', 'Tailwind CSS']],
  ['Files', ['PDF', 'DOCX', 'TXT', 'OCR']],
]

export const aboutContent = {
  en: {
    nav: { label: 'Pages', home: 'Home', about: 'About', start: 'Get to know' },
    badge: 'Proof of concept',
    tech: {
      eyebrow: 'Tech stack',
      titleA: 'Built with',
      titleB: ' RAG',
      steps: [
        ['Read', 'PDF, DOCX, TXT and scans.'],
        ['Search', 'Keywords plus meaning.'],
        ['Answer', 'From the best passages only.'],
        ['Cite', 'Open the source page.'],
      ],
      more: 'Get to know Asal',
      chips: ['RAG', 'Semantic search', 'Citations', 'OCR'],
    },
    home: {
      featEyebrow: 'Key features',
      featTitle: 'What it does',
      features: [
        ['Ask in plain words', 'Questions in English or Malay.'],
        ['Cited answers', 'Every answer links to its page.'],
        ['Approval first', 'Only approved documents are used.'],
        ['Private workspace', 'Each organisation is separate.'],
      ],
    },
    about: {
      eyebrow: 'About',
      title: 'A document assistant that shows its evidence',
      titleMark: 'shows its evidence',
      lead: 'Ask a question. Get an answer with the source passage beside it.',
      worksTitle: 'Works today',
      works: [
        'Upload PDF, DOCX and TXT, with OCR for scans',
        'Keyword and semantic search',
        'Answers with page citations',
        'Roles, approvals and private workspaces',
      ],
      notTitle: 'Not yet',
      not: [
        'No vector database or reranker',
        'No billing or password reset',
        'No production security review',
      ],
      stackTitle: 'Tech stack',
      safetyTitle: 'Before you try it',
      safety: [
        'Demo only. Do not upload confidential documents.',
        'Answers can be wrong. Check the source.',
      ],
      source: 'View the source code',
    },
    start: {
      eyebrow: 'Get to know',
      title: 'How Asal finds an answer',
      titleMark: 'finds an answer',
      lead: 'Four steps from question to proof.',
      termsTitle: 'Three terms',
      terms: [
        ['RAG', 'Find the relevant text first, then answer from it.'],
        ['Embedding', 'Numbers that capture meaning, so English can match Malay.'],
        ['Citation', 'The passage and page an answer used.'],
      ],
      tryTitle: 'Try it',
      tryIt: [
        ['Sign up', 'Create a private workspace.'],
        ['Add documents', 'Upload a file or use the samples.'],
        ['Ask', 'In English or Malay.'],
        ['Check', 'Open the cited source.'],
      ],
      cta: 'Create an organisation',
    },
  },
  ms: {
    nav: { label: 'Halaman', home: 'Utama', about: 'Perihal', start: 'Kenali Asal' },
    badge: 'Bukti konsep',
    tech: {
      eyebrow: 'Teknologi',
      titleA: 'Dibina dengan',
      titleB: ' RAG',
      steps: [
        ['Baca', 'PDF, DOCX, TXT dan imbasan.'],
        ['Cari', 'Kata kunci serta makna.'],
        ['Jawab', 'Daripada petikan terbaik sahaja.'],
        ['Rujuk', 'Buka muka surat sumber.'],
      ],
      more: 'Kenali Asal',
      chips: ['RAG', 'Carian semantik', 'Rujukan', 'OCR'],
    },
    home: {
      featEyebrow: 'Ciri utama',
      featTitle: 'Apa yang ia lakukan',
      features: [
        ['Tanya dengan mudah', 'Soalan dalam Bahasa Inggeris atau Melayu.'],
        ['Jawapan berpetikan', 'Setiap jawapan dipautkan ke muka suratnya.'],
        ['Kelulusan dahulu', 'Hanya dokumen yang diluluskan digunakan.'],
        ['Ruang kerja persendirian', 'Setiap organisasi diasingkan.'],
      ],
    },
    about: {
      eyebrow: 'Perihal',
      title: 'Pembantu dokumen yang menunjukkan buktinya',
      titleMark: 'menunjukkan buktinya',
      lead: 'Tanya soalan. Dapatkan jawapan dengan petikan sumber di sebelahnya.',
      worksTitle: 'Sudah berfungsi',
      works: [
        'Muat naik PDF, DOCX dan TXT, dengan OCR untuk imbasan',
        'Carian kata kunci dan semantik',
        'Jawapan dengan rujukan muka surat',
        'Peranan, kelulusan dan ruang kerja persendirian',
      ],
      notTitle: 'Belum ada',
      not: [
        'Tiada pangkalan data vektor atau penyusun semula',
        'Tiada pengebilan atau tetapan semula kata laluan',
        'Tiada semakan keselamatan peringkat produksi',
      ],
      stackTitle: 'Teknologi',
      safetyTitle: 'Sebelum anda mencuba',
      safety: [
        'Demo sahaja. Jangan muat naik dokumen sulit.',
        'Jawapan boleh salah. Semak sumbernya.',
      ],
      source: 'Lihat kod sumber',
    },
    start: {
      eyebrow: 'Kenali Asal',
      title: 'Cara Asal mencari jawapan',
      titleMark: 'mencari jawapan',
      lead: 'Empat langkah dari soalan hingga bukti.',
      termsTitle: 'Tiga istilah',
      terms: [
        ['RAG', 'Cari teks yang berkaitan dahulu, kemudian jawab daripadanya.'],
        ['Vektor teks', 'Nombor yang mewakili makna, supaya Bahasa Inggeris boleh padan dengan Bahasa Melayu.'],
        ['Rujukan', 'Petikan dan muka surat yang digunakan oleh jawapan.'],
      ],
      tryTitle: 'Cuba',
      tryIt: [
        ['Daftar', 'Wujudkan ruang kerja persendirian.'],
        ['Tambah dokumen', 'Muat naik fail atau guna contoh.'],
        ['Tanya', 'Dalam Bahasa Inggeris atau Melayu.'],
        ['Semak', 'Buka sumber yang dirujuk.'],
      ],
      cta: 'Wujudkan organisasi',
    },
  },
}
