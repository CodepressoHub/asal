const IGNORED = new Set([
  'the', 'and', 'for', 'from', 'with', 'what', 'when', 'where', 'which', 'who', 'how', 'are', 'does', 'this', 'that',
  'apa', 'apakah', 'yang', 'dan', 'dari', 'untuk', 'bagi', 'pada',
])

export function highlightKeywords(text, question = '') {
  const terms = new Set(
    (question.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((term) => term.length >= 3 && !IGNORED.has(term)),
  )

  return text.split(/([\p{L}\p{N}]+)/u).map((part, index) =>
    terms.has(part.toLowerCase()) ? (
      <mark key={index} className="bg-mark px-0.5 text-ink">{part}</mark>
    ) : (
      part
    ),
  )
}

/**
 * Splits an answer into claims. Each claim is the clause that precedes a run of
 * [n] markers, so the UI can bind that clause to its source passages.
 */
export function buildClaims(answer = '') {
  const groups = []
  let current = null

  answer.split(/(\[\d+\])/g).forEach((token) => {
    const marker = token.match(/^\[(\d+)\]$/)

    if (marker) {
      if (!current) current = { text: '', nums: [] }
      current.nums.push(Number(marker[1]))
    } else if (token) {
      if (current) groups.push(current)
      current = { text: token, nums: [] }
    }
  })

  if (current) groups.push(current)

  return groups.map((group) => {
    if (!group.nums.length) return { lead: group.text, claim: '', nums: [] }

    const boundary = Math.max(
      group.text.lastIndexOf('. '),
      group.text.lastIndexOf('! '),
      group.text.lastIndexOf('? '),
      group.text.lastIndexOf('\n'),
    )
    const cut = boundary === -1 ? 0 : boundary + 1

    return { lead: group.text.slice(0, cut), claim: group.text.slice(cut), nums: group.nums }
  })
}

const DAY_WORDS = {
  en: { today: 'Today', yesterday: 'Yesterday', earlier: 'Earlier' },
  ms: { today: 'Hari ini', yesterday: 'Semalam', earlier: 'Sebelumnya' },
}

export function formatDay(value, lang = 'en') {
  const words = DAY_WORDS[lang] || DAY_WORDS.en
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return words.earlier

  const startOfDay = (input) => new Date(input.getFullYear(), input.getMonth(), input.getDate()).getTime()
  const diff = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000)

  if (diff === 0) return words.today
  if (diff === 1) return words.yesterday

  return date.toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatTime(value, lang = 'en') {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString(lang === 'ms' ? 'ms-MY' : 'en-GB', { hour: '2-digit', minute: '2-digit' })
}

const FIGURE = /(?<![\p{L}\p{N}/.,])(RM\s?)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*(%|hari|days?|bulan|months?|minggu|weeks?|tahun|years?|jam|hours?|minit|minutes?|peratus|kali|orang)?(?![\p{L}\p{N}])/iu

/**
 * Finds the first quantity in a sentence ("14 hari", "RM 500", "7 days") so the
 * answer can lead with it. A bare number is not a quantity, so it needs a unit or RM.
 */
export function findFigure(text = '') {
  const match = text.replace(/\[\d+\]/g, ' ').match(FIGURE)
  if (!match) return null

  const [, currency, whole, decimals, unit] = match
  if (!currency && !unit) return null

  return {
    value: `${whole}${decimals ? `.${decimals}` : ''}`,
    unit: unit ? unit.toLowerCase() : '',
    currency: currency ? 'RM' : '',
  }
}
