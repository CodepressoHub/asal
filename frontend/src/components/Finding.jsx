import { useMemo, useRef, useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { useI18n } from '../i18n/context.js'
import { buildClaims, highlightKeywords } from '../lib/text.jsx'

/**
 * An answer typeset as evidence: each claim is ruled in stamp red and carries a
 * numbered marker. Activating a marker (hover, focus, tap) lights the claim and
 * its source passage together, so the reader can see what backs every sentence.
 */
export default function Finding({ chat, fresh = false, readOnly = false, stacked = false, busyDocumentId = null, onOpenSource }) {
  const { t } = useI18n()
  const citations = useMemo(() => (chat.citations || []).slice(0, 6), [chat.citations])
  const claims = useMemo(() => {
    const groups = buildClaims(chat.answer).map((group) => ({
      ...group,
      known: group.nums.filter((n) => citations[n - 1]),
    }))

    return groups.map((group, position) => ({
      ...group,
      index: group.known.length ? groups.slice(0, position).filter((earlier) => earlier.known.length).length : -1,
    }))
  }, [chat.answer, citations])
  const noteRefs = useRef({})

  const firstMarker = claims.find((group) => group.nums.some((n) => citations[n - 1]))?.nums[0] ?? null
  const [active, setActive] = useState(fresh ? firstMarker : null)
  const idBase = `finding-${chat.id ?? 'new'}`

  function activate(number, { scroll = false } = {}) {
    setActive(number)

    if (scroll && !window.matchMedia('(min-width: 1024px)').matches) {
      noteRefs.current[number]?.scrollIntoView({
        block: 'nearest',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    }
  }

  return (
    <article
      className={`grid gap-x-16 gap-y-8 ${stacked ? '' : 'lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]'}`}
      aria-label={t('ans.aria')}
    >
      <div>
        <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-widest text-faint">
          <span>{chat.provider === 'openai' ? t('ans.aiFull') : t('ans.extract')}</span>
          <span aria-hidden="true">/</span>
          <span>
            {citations.length} {t(citations.length === 1 ? 'ans.source.one' : 'ans.source.other')}
          </span>
        </p>

        <p className="t-lead text-ink">
          {claims.map((group, groupIndex) => {
            const { known, index } = group

            return (
              <span key={groupIndex}>
                {group.lead}
                {known.length ? (
                  <>
                    <span
                      className="claim"
                      data-on={known.includes(active)}
                      data-fresh={fresh}
                      style={{ '--i': index }}
                      onMouseEnter={() => activate(known[0])}
                    >
                      {group.claim}
                    </span>
                    {known.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`marker relative -top-[0.55em] mx-[3px] inline-grid size-[1.15rem] place-items-center align-baseline font-mono text-xs font-medium leading-none ${
                          active === n ? 'rounded bg-acid text-white' : 'rounded bg-acid/10 text-acid hover:bg-acid hover:text-white'
                        }`}
                        aria-label={`${t('ans.sourceN', { n })}: ${citations[n - 1].document_title}${citations[n - 1].page ? `, ${t('common.page').toLowerCase()} ${citations[n - 1].page}` : ''}`}
                        aria-controls={`${idBase}-note-${n}`}
                        aria-pressed={active === n}
                        onMouseEnter={() => activate(n)}
                        onFocus={() => activate(n)}
                        onClick={() => activate(n, { scroll: true })}
                      >
                        {n}
                      </button>
                    ))}
                  </>
                ) : (
                  group.claim
                )}
              </span>
            )
          })}
        </p>

        <p className="mt-6 max-w-prose border-t border-rule pt-3 text-sm leading-5 text-ink-soft">
          {t('ans.disclaimer')}
        </p>
      </div>

      {citations.length > 0 && (
        <ol className={`grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3 ${stacked ? '' : 'lg:pt-9'}`} aria-label={t('ans.sourcePassages')}>
          {citations.map((citation, index) => {
            const number = index + 1
            const on = active === number
            const busy = busyDocumentId === citation.document_id

            return (
              <li
                key={`${citation.document_id}-${citation.chunk_index}-${index}`}
                id={`${idBase}-note-${number}`}
                ref={(node) => {
                  noteRefs.current[number] = node
                }}
                className={`note border-l-2 py-1 pl-4 ${
                  on ? 'border-stamp bg-sheet' : active ? 'border-rule opacity-60' : 'border-rule'
                }`}
                data-fresh={fresh}
                style={{ '--i': index }}
                onMouseEnter={() => activate(number)}
              >
                <div className="flex items-baseline gap-3">
                  <span className={`font-mono text-xs font-medium ${on ? 'text-stamp' : 'text-faint'}`}>
                    {String(number).padStart(2, '0')}
                  </span>
                  <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{citation.document_title}</h3>
                  {citation.page && <span className="shrink-0 font-mono text-xs text-faint">{t('common.pageAbbr')}{citation.page}</span>}
                </div>
                <p className={`mt-1.5 text-sm leading-5 text-ink-soft ${on ? '' : 'line-clamp-3'}`}>
                  {highlightKeywords(citation.chunk, chat.question)}
                </p>
                {!readOnly && (
                  <button
                    type="button"
                    className="mt-2 inline-flex min-h-8 items-center gap-1.5 text-sm text-acid hover:underline disabled:opacity-60"
                    onClick={() => onOpenSource(citation, chat.question)}
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="animate-spin" size={13} aria-hidden="true" /> : <ExternalLink size={13} aria-hidden="true" />}
                    {t('ans.openSource')}{citation.page ? `, ${t('common.page').toLowerCase()} ${citation.page}` : ''}
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </article>
  )
}

export function FindingSkeleton() {
  const { t } = useI18n()

  return (
    <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]" role="status" aria-live="polite">
      <div className="grid content-start gap-3">
        <span className="sr-only">{t('ans.reading')}</span>
        <p className="mb-1 font-mono text-xs uppercase tracking-widest text-faint">{t('ans.reading')}</p>
        <div className="skeleton h-6 w-full" />
        <div className="skeleton h-6 w-[92%]" />
        <div className="skeleton h-6 w-[64%]" />
      </div>
      <div className="grid content-start gap-3 lg:pt-9">
        {[0, 1].map((item) => (
          <div key={item} className="border-l-2 border-rule py-1 pl-4">
            <div className="skeleton mb-2 h-4 w-2/3" />
            <div className="skeleton h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
