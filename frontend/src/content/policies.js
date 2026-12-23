/*
  Policy copy in English (en) and Malay as used in Malaysia (ms).
  Both languages share the same keys and item order.
*/
export const policyList = {
  en: [
    ['privacy', 'Privacy'],
    ['terms', 'Terms'],
    ['ethics', 'AI ethics & safety'],
    ['responsible', 'Responsible use'],
    ['retention', 'Retention & security'],
  ],
  ms: [
    ['privacy', 'Privasi'],
    ['terms', 'Terma'],
    ['ethics', 'Etika dan keselamatan AI'],
    ['responsible', 'Penggunaan bertanggungjawab'],
    ['retention', 'Pengekalan dan keselamatan'],
  ],
}

export const policyContent = {
  en: {
    privacy: {
      label: 'Privacy',
      title: 'Privacy Policy',
      intro: 'Asal processes account details, uploaded documents, questions, and answer history only to provide document search and AI assistance.',
      items: [
        ['Information collected', 'Account name, email, role, uploaded files, extracted text, questions, citations, and technical request data may be processed.'],
        ['How information is used', 'Information is used to authenticate users, extract document text, retrieve relevant passages, generate answers, and maintain history.'],
        ['Document access', 'Users may access their own documents and approved shared documents. A user’s upload is held until an administrator approves it and is not used in answers before then. Administrators can manage organization documents and approvals.'],
        ['Third-party AI services', 'When an external AI provider is configured, selected document excerpts and the question may be transmitted to that provider.'],
        ['Your choices', 'Authorized users can remove their uploaded documents. Contact the system administrator for account or organization-level privacy requests.'],
      ],
      checklist: ['Upload only authorized information.', 'Remove files that are no longer needed.', 'Review external AI configuration before sharing sensitive data.'],
    },
    terms: {
      label: 'Legal',
      title: 'Terms of Service',
      intro: 'By using Asal, users agree to use the service lawfully, respect document permissions, and verify AI-generated information before relying on it.',
      items: [
        ['Authorized use', 'Use Asal only for legitimate organizational or personal document-assistance purposes.'],
        ['Account responsibility', 'Keep credentials secure and do not use another person’s account or role without authorization.'],
        ['Uploaded content', 'You must have the right to upload, process, and share every document submitted to Asal.'],
        ['No guaranteed accuracy', 'AI, OCR, and retrieval results may be incomplete or incorrect. Citations and original documents must be reviewed.'],
        ['Service changes', 'Features, limits, integrations, and these terms may be updated as the application evolves.'],
      ],
      checklist: ['Respect copyright and confidentiality.', 'Do not misuse access controls.', 'Verify important answers against original documents.'],
    },
    ethics: {
      label: 'Responsible AI',
      title: 'AI Ethics & Safety Policy',
      intro: 'Asal should assist human judgment, not replace legal, medical, financial, employment, or safety-critical decision-making.',
      items: [
        ['Fairness', 'Do not use Asal to discriminate or make decisions based on protected or irrelevant personal characteristics.'],
        ['Transparency', 'Clearly identify AI-generated content and retain citations so users can inspect the supporting source.'],
        ['Safety', 'Do not use the system to facilitate harm, deception, harassment, surveillance, or illegal activity.'],
        ['Human oversight', 'A qualified person must review high-impact answers and remain accountable for the final decision.'],
        ['Continuous review', 'Report harmful, biased, inaccurate, or unsafe outputs so system behavior can be assessed and improved.'],
      ],
      checklist: ['Open the cited passage.', 'Check context and document date.', 'Escalate uncertain high-impact decisions.'],
    },
    responsible: {
      label: 'Usage standard',
      title: 'Responsible AI Use Policy',
      intro: 'Users must apply practical safeguards whenever they ask questions, interpret answers, or share AI-generated output.',
      items: [
        ['Ask precise questions', 'Use clear terms, select the relevant documents, and avoid assuming that all available files contain the answer.'],
        ['Validate every answer', 'Review citations, page numbers, surrounding context, calculations, and the current approval status.'],
        ['Limit sensitive prompts', 'Do not include passwords, API keys, private identifiers, or confidential details that are unnecessary for the task.'],
        ['Do not automate final decisions', 'AI output must not directly approve claims, hiring, discipline, access, payments, or legal conclusions.'],
        ['Share responsibly', 'When forwarding an answer, include its source and make clear that it was generated with AI assistance.'],
      ],
      checklist: ['Select relevant documents.', 'Review all cited evidence.', 'State uncertainty when sharing results.'],
    },
    retention: {
      label: 'Security',
      title: 'Data Retention & Security Policy',
      intro: 'Asal stores uploaded files, extracted text, account data, and question history to operate the service and support traceability.',
      items: [
        ['Retention period', 'Data should be retained only while it remains necessary for the organization’s approved operational or legal purpose.'],
        ['Deletion', 'Authorized owners and administrators can remove documents. Related historical citations may no longer open after deletion.'],
        ['Access control', 'Authentication and role-based permissions restrict access to private, owned, and approved shared documents.'],
        ['Storage protection', 'Deployments should use encrypted transport, protected storage volumes, secure backups, and restricted database access.'],
        ['Incident response', 'Suspected unauthorized access, data loss, or credential exposure must be reported promptly to the system administrator.'],
      ],
      checklist: ['Review old documents regularly.', 'Remove unnecessary data.', 'Use secure deployment secrets and backups.'],
    },
  },

  ms: {
    privacy: {
      label: 'Privasi',
      title: 'Dasar Privasi',
      intro: 'Asal memproses butiran akaun, dokumen yang dimuat naik, soalan dan sejarah jawapan hanya bagi menyediakan carian dokumen dan bantuan AI.',
      items: [
        ['Maklumat yang dikumpul', 'Nama akaun, e-mel, peranan, fail yang dimuat naik, teks yang diekstrak, soalan, rujukan petikan dan data teknikal permintaan mungkin diproses.'],
        ['Cara maklumat digunakan', 'Maklumat digunakan untuk mengesahkan pengguna, mengekstrak teks dokumen, mendapatkan petikan yang berkaitan, menjana jawapan dan menyimpan sejarah.'],
        ['Akses dokumen', 'Pengguna boleh mengakses dokumen mereka sendiri dan dokumen kongsi yang telah diluluskan. Dokumen yang dimuat naik oleh pengguna ditahan sehingga diluluskan oleh pentadbir dan tidak digunakan dalam jawapan sebelum itu. Pentadbir boleh menguruskan dokumen dan kelulusan organisasi.'],
        ['Perkhidmatan AI pihak ketiga', 'Apabila penyedia AI luaran dikonfigurasikan, petikan dokumen terpilih dan soalan mungkin dihantar kepada penyedia tersebut.'],
        ['Pilihan anda', 'Pengguna yang diberi kuasa boleh memadam dokumen yang mereka muat naik. Hubungi pentadbir sistem untuk permintaan privasi peringkat akaun atau organisasi.'],
      ],
      checklist: ['Muat naik maklumat yang dibenarkan sahaja.', 'Padam fail yang tidak lagi diperlukan.', 'Semak konfigurasi AI luaran sebelum berkongsi data sensitif.'],
    },
    terms: {
      label: 'Perundangan',
      title: 'Terma Perkhidmatan',
      intro: 'Dengan menggunakan Asal, pengguna bersetuju menggunakan perkhidmatan ini secara sah, menghormati kebenaran akses dokumen dan mengesahkan maklumat yang dijana AI sebelum bergantung kepadanya.',
      items: [
        ['Penggunaan yang dibenarkan', 'Gunakan Asal hanya untuk tujuan bantuan dokumen yang sah, sama ada bagi organisasi atau peribadi.'],
        ['Tanggungjawab akaun', 'Pastikan kelayakan log masuk selamat dan jangan menggunakan akaun atau peranan orang lain tanpa kebenaran.'],
        ['Kandungan yang dimuat naik', 'Anda mestilah mempunyai hak untuk memuat naik, memproses dan berkongsi setiap dokumen yang diserahkan kepada Asal.'],
        ['Ketepatan tidak dijamin', 'Hasil AI, OCR dan perolehan semula mungkin tidak lengkap atau tidak tepat. Rujukan petikan dan dokumen asal mestilah disemak.'],
        ['Perubahan perkhidmatan', 'Ciri, had, integrasi dan terma ini boleh dikemas kini seiring dengan perkembangan aplikasi.'],
      ],
      checklist: ['Hormati hak cipta dan kerahsiaan.', 'Jangan salah guna kawalan akses.', 'Sahkan jawapan penting dengan dokumen asal.'],
    },
    ethics: {
      label: 'AI Bertanggungjawab',
      title: 'Dasar Etika dan Keselamatan AI',
      intro: 'Asal hendaklah membantu pertimbangan manusia, bukan menggantikan pembuatan keputusan yang melibatkan undang-undang, perubatan, kewangan, pekerjaan atau keselamatan kritikal.',
      items: [
        ['Keadilan', 'Jangan gunakan Asal untuk melakukan diskriminasi atau membuat keputusan berdasarkan ciri peribadi yang dilindungi atau tidak relevan.'],
        ['Ketelusan', 'Kenal pasti kandungan yang dijana AI dengan jelas dan simpan rujukan petikan supaya pengguna dapat memeriksa sumber sokongan.'],
        ['Keselamatan', 'Jangan gunakan sistem ini untuk memudahkan kemudaratan, penipuan, gangguan, pengawasan atau aktiviti yang menyalahi undang-undang.'],
        ['Pengawasan manusia', 'Orang yang berkelayakan mesti menyemak jawapan yang berimpak tinggi dan kekal bertanggungjawab terhadap keputusan akhir.'],
        ['Semakan berterusan', 'Laporkan output yang berbahaya, berat sebelah, tidak tepat atau tidak selamat supaya tingkah laku sistem dapat dinilai dan dipertingkatkan.'],
      ],
      checklist: ['Buka petikan yang dirujuk.', 'Semak konteks dan tarikh dokumen.', 'Rujuk kepada pihak atasan bagi keputusan berimpak tinggi yang tidak pasti.'],
    },
    responsible: {
      label: 'Piawaian penggunaan',
      title: 'Dasar Penggunaan AI yang Bertanggungjawab',
      intro: 'Pengguna mesti mengamalkan langkah perlindungan yang praktikal setiap kali bertanya soalan, mentafsir jawapan atau berkongsi output yang dijana AI.',
      items: [
        ['Tanya soalan yang tepat', 'Gunakan istilah yang jelas, pilih dokumen yang berkaitan dan jangan menganggap bahawa semua fail yang ada mengandungi jawapannya.'],
        ['Sahkan setiap jawapan', 'Semak rujukan petikan, nombor muka surat, konteks sekeliling, pengiraan dan status kelulusan semasa.'],
        ['Hadkan maklumat sensitif dalam soalan', 'Jangan sertakan kata laluan, kunci API, pengenalan peribadi atau butiran sulit yang tidak diperlukan untuk tugasan tersebut.'],
        ['Jangan automasikan keputusan akhir', 'Output AI tidak boleh terus meluluskan tuntutan, pengambilan pekerja, tindakan tatatertib, akses, pembayaran atau kesimpulan undang-undang.'],
        ['Berkongsi dengan bertanggungjawab', 'Apabila memajukan sesuatu jawapan, sertakan sumbernya dan nyatakan dengan jelas bahawa ia dijana dengan bantuan AI.'],
      ],
      checklist: ['Pilih dokumen yang berkaitan.', 'Semak semua bukti yang dirujuk.', 'Nyatakan ketidakpastian apabila berkongsi hasil.'],
    },
    retention: {
      label: 'Keselamatan',
      title: 'Dasar Pengekalan dan Keselamatan Data',
      intro: 'Asal menyimpan fail yang dimuat naik, teks yang diekstrak, data akaun dan sejarah soalan bagi mengendalikan perkhidmatan dan menyokong kebolehkesanan.',
      items: [
        ['Tempoh pengekalan', 'Data hanya perlu dikekalkan selagi ia diperlukan untuk tujuan operasi atau undang-undang organisasi yang telah diluluskan.'],
        ['Pemadaman', 'Pemilik yang diberi kuasa dan pentadbir boleh memadam dokumen. Rujukan petikan lampau yang berkaitan mungkin tidak lagi dapat dibuka selepas pemadaman.'],
        ['Kawalan akses', 'Pengesahan dan kebenaran berasaskan peranan menghadkan akses kepada dokumen peribadi, milik sendiri dan dokumen kongsi yang diluluskan.'],
        ['Perlindungan storan', 'Pemasangan hendaklah menggunakan penghantaran yang disulitkan, volum storan yang dilindungi, sandaran yang selamat dan akses pangkalan data yang terhad.'],
        ['Tindak balas insiden', 'Akses tanpa kebenaran, kehilangan data atau pendedahan kelayakan yang disyaki mesti dilaporkan dengan segera kepada pentadbir sistem.'],
      ],
      checklist: ['Semak dokumen lama secara berkala.', 'Padam data yang tidak diperlukan.', 'Gunakan rahsia pemasangan dan sandaran yang selamat.'],
    },
  },
}
