<?php

/*
 * Retrieval benchmark over the five fictional sample documents.
 * Each entry: [kind, question, file of the document that answers it, or null if none does].
 * Add questions freely; do not reword them just to improve a score.
 */
return [
    // Same words as the document.
    ['wording', 'bila Dasar Psikologi Agensi berkuat kuasa', 'contoh-pekeliling-dasar-psikologi.pdf'],
    ['wording', 'permohonan Cuti Kecederaan dalam tempoh berapa hari', 'contoh-surat-cuti-kecederaan.pdf'],
    ['wording', 'tarikh akhir Pelan Pembangunan Individu', 'contoh-surat-pembangunan-kompetensi.pdf'],
    ['wording', 'sokongan awal ahli jaringan Rakan Pembimbing', 'contoh-siaran-rakan-pembimbing.pdf'],
    ['wording', 'berapa hari latihan setahun untuk setiap pegawai', 'contoh-siaran-pembelajaran.pdf'],

    // Malay, in different words.
    ['paraphrase', 'saya cedera masa bertugas, apa yang boleh dipohon', 'contoh-surat-cuti-kecederaan.pdf'],
    ['paraphrase', 'adakah rehat sebab kemalangan kerja memotong baki cuti tahunan', 'contoh-surat-cuti-kecederaan.pdf'],
    ['paraphrase', 'rahsia perbincangan dengan kaunselor dijaga atau tidak', 'contoh-pekeliling-dasar-psikologi.pdf'],
    ['paraphrase', 'markah penilaian kemahiran boleh digunakan untuk menghukum staf', 'contoh-surat-pembangunan-kompetensi.pdf'],
    ['paraphrase', 'kakitangan tertekan boleh dapat bantuan daripada siapa', 'contoh-siaran-rakan-pembimbing.pdf'],
    ['paraphrase', 'galakan supaya pekerja terus menimba ilmu', 'contoh-siaran-pembelajaran.pdf'],

    // English questions about Malay documents.
    ['english', 'leave for staff hurt while on duty', 'contoh-surat-cuti-kecederaan.pdf'],
    ['english', 'when does the mental wellbeing policy start', 'contoh-pekeliling-dasar-psikologi.pdf'],
    ['english', 'who must appoint a coordinating officer and report every quarter', 'contoh-pekeliling-dasar-psikologi.pdf'],
    ['english', 'how often are skills assessed', 'contoh-surat-pembangunan-kompetensi.pdf'],
    ['english', 'deadline for the individual development plan', 'contoh-surat-pembangunan-kompetensi.pdf'],
    ['english', 'peer support for colleagues under stress', 'contoh-siaran-rakan-pembimbing.pdf'],
    ['english', 'how many training days a year are encouraged', 'contoh-siaran-pembelajaran.pdf'],

    // Short or partial.
    ['short', 'cuti kecederaan', 'contoh-surat-cuti-kecederaan.pdf'],
    ['short', 'kesejahteraan psikologi digital', 'contoh-siaran-rakan-pembimbing.pdf'],

    // Nothing in the documents answers these: the right result is no passage.
    ['off-topic', 'resepi nasi lemak sambal sotong', null],
    ['off-topic', 'what is the exchange rate for Japanese yen', null],
    ['off-topic', 'jadual penerbangan ke Kota Kinabalu', null],
    ['off-topic', 'how do I replace a flat bicycle tyre', null],
];
