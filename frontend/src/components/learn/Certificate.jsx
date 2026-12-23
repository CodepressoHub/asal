import { useState } from 'react'
import { Award, Loader2 } from 'lucide-react'
import { useI18n } from '../../i18n/context.js'

/*
  The server issues the certificate (POST /learn/certificate) only after every
  lesson and task is done; this just draws its PDF. Anyone can check the code
  at GET /api/certificates/{code}.
*/
export default function Certificate({ text, unlocked, issueCertificate, buttonClass }) {
  const { locale } = useI18n()
  const c = text.certificate
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function download() {
    setBusy(true)
    setError('')
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
      const doc = await PDFDocument.create()
      const page = doc.addPage([842, 595])
      const bold = await doc.embedFont(StandardFonts.HelveticaBold)
      const regular = await doc.embedFont(StandardFonts.Helvetica)
      const cert = await issueCertificate()
      const name = cert.name
      const date = new Date(cert.issued_at).toLocaleDateString(locale || 'en')
      const id = cert.code
      const ink = rgb(0.114, 0.137, 0.251)

      const center = (str, y, size, font) =>
        page.drawText(str, { x: (842 - font.widthOfTextAtSize(str, size)) / 2, y, size, font, color: ink })

      page.drawRectangle({ x: 24, y: 24, width: 794, height: 547, borderColor: rgb(0.208, 0.337, 0.878), borderWidth: 3 })
      center('ASAL', 490, 22, bold)
      center(c.heading, 420, 34, bold)
      center(name, 330, 30, bold)
      center(c.body, 285, 16, regular)
      center(`${c.date}: ${date}`, 120, 12, regular)
      center(`${c.id}: ${id}`, 100, 12, regular)

      const bytes = await doc.save()
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `asal-certificate-${id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (exception) {
      setError(exception.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-xl">
      <p className="t-lead text-ink-soft">{unlocked ? c.ready : c.locked}</p>
      <button type="button" className={`${buttonClass} mt-6`} disabled={!unlocked || busy} onClick={download}>
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Award size={16} aria-hidden="true" />}
        {c.download}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-stamp-deep">{error}</p>}
    </div>
  )
}
