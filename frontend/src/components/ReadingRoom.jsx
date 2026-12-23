import { useMemo, useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import { useI18n } from '../i18n/context.js'
import { buildClaims, findFigure, highlightKeywords } from '../lib/text.jsx'

/**
 * The answer as a poster. If the answer turns on a quantity ("14 hari") that
 * quantity is set at monument scale, bound to the source it came from. The
 * evidence sits beside it as a document slip showing the exact retrieved passage.
 */
export default function ReadingRoom({ chat, fresh = false, busyDocumentId = null, onOpenSource }) {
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

  const figure = useMemo(() => {
    const hits = claims
      .map((group) => ({ found: findFigure(`${group.lead}${group.claim}`), source: group.known[0] ?? null }))
      .filter((hit) => hit.found)

    return hits.length ? { ...hits[0].found, source: hits[0].source } : null
  }, [claims])

  const firstMarker = claims.find((group) => group.known.length)?.known[0] ?? (citations.length ? 1 : null)
  const [active, setActive] = useState(firstMarker)
  const folio = active ? citations[active - 1] : null
  const busy = folio && busyDocumentId === folio.document_id
  const idBase = `room-${chat.id ?? 'new'}`
  const figureSource = figure?.source ? citations[figure.source - 1] : null
  const stampLabel = folio
    ? `${t('ans.cited')} · ${folio.page ? `${t('common.pageAbbr')}${folio.page}` : `§${folio.chunk_index + 1}`}`
    : ''

  return (
    <article
      className="relative overflow-hidden glass rounded-[40px] px-5 py-8 sm:px-10 sm:py-12 lg:px-14"
      aria-label={t('ans.aria')}
    >
      <div className="relative grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <div className="flex min-w-0 flex-col">
          <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-widest text-bone/60">
            <span>{t('ans.label')}</span>
            <span aria-hidden="true">·</span>
            <span>{chat.provider === 'openai' ? t('ans.ai') : t('ans.extract')}</span>
            <span aria-hidden="true">·</span>
            <span>
              {citations.length} {t(citations.length === 1 ? 'ans.source.one' : 'ans.source.other')}
            </span>
          </p>

          {figure && (
            <div className="mb-8">
              <p className="flex items-end gap-x-4" aria-label={`${t('ans.figure')}: ${figure.currency} ${figure.value} ${figure.unit}`}>
                {figure.currency && (
                  <span aria-hidden="true" className="t-title figure-grad pb-[0.25em]">
                    {figure.currency}
                  </span>
                )}
                <span aria-hidden="true" className="t-figure figure-grad pb-[0.06em]">
                  {figure.value}
                </span>
                {figure.unit && (
                  <span aria-hidden="true" className="t-title pb-[0.2em] text-bone">
                    {figure.unit}
                  </span>
                )}
              </p>
              <p className="mt-5 font-mono text-xs uppercase tracking-widest text-bone/60">
                {figureSource ? (
                  <button
                    type="button"
                    className="min-h-8 border-b border-acid/60 text-acid transition-colors hover:text-bone"
                    onClick={() => setActive(figure.source)}
                  >
                    {t('ans.backed')} {String(figure.source).padStart(2, '0')}
                    {figureSource.page ? ` · ${t('common.pageAbbr')}${figureSource.page}` : ''}
                  </button>
                ) : (
                  t('ans.unbacked')
                )}
              </p>
            </div>
          )}

          <p
            className="t-answer text-bone"
          >
            {claims.map((group, groupIndex) => {
              const { known, index } = group

              return (
                <span key={groupIndex}>
                  {group.lead}
                  {known.length ? (
                    <>
                      <span
                        className="claim-room"
                        data-on={known.includes(active)}
                        data-fresh={fresh}
                        style={{ '--i': index }}
                        onMouseEnter={() => setActive(known[0])}
                      >
                        {group.claim}
                      </span>
                      {known.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`marker relative -top-[0.6em] mx-[3px] inline-grid size-[1.35rem] place-items-center rounded-md align-baseline font-mono text-xs font-medium leading-none ${
                            active === n ? 'bg-acid text-white' : 'bg-bone/10 text-bone hover:bg-acid hover:text-white'
                          }`}
                          aria-label={`${t('ans.showSource')} ${n}: ${citations[n - 1].document_title}${citations[n - 1].page ? `, ${t('common.page').toLowerCase()} ${citations[n - 1].page}` : ''}`}
                          aria-controls={`${idBase}-folio`}
                          aria-pressed={active === n}
                          onMouseEnter={() => setActive(n)}
                          onFocus={() => setActive(n)}
                          onClick={() => setActive(n)}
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

          {citations.length > 1 && (
            <div className="mt-10 flex flex-wrap gap-2 lg:mt-auto lg:pt-10" role="group" aria-label={t('ans.sourcesGroup')}>
              {citations.map((citation, index) => {
                const number = index + 1

                return (
                  <button
                    key={`${citation.document_id}-${citation.chunk_index}-${index}`}
                    type="button"
                    aria-pressed={active === number}
                    onClick={() => setActive(number)}
                    className={`min-h-10 rounded-xl border px-4 font-mono text-xs transition-colors ${
                      active === number
                        ? 'border-acid bg-acid text-white'
                        : 'border-bone/30 text-bone/80 hover:border-acid hover:text-acid'
                    }`}
                  >
                    {String(number).padStart(2, '0')}
                    {citation.page ? ` · ${t('common.pageAbbr')}${citation.page}` : ''}
                  </button>
                )
              })}
            </div>
          )}

          <p className="mt-8 max-w-prose border-t border-bone/15 pt-3 text-sm leading-5 text-bone/60">
            {t('ans.disclaimer')}
          </p>
        </div>

        {folio && (
          <div id={`${idBase}-folio`} className="min-w-0 lg:pt-10" aria-live="polite">
            <p className="mb-5 flex justify-between font-mono text-xs uppercase tracking-widest text-bone/60">
              <span>
                {t('ans.evidence', { a: String(active).padStart(2, '0'), b: String(citations.length).padStart(2, '0') })}
              </span>
              {citations.length > 1 && <span aria-hidden="true">{t('ans.sheets', { n: citations.length })}</span>}
            </p>

            <div className="folio-stack" data-sheets={Math.min(citations.length, 3)}>
              <section
                key={active}
                className="folio relative rounded-2xl bg-white/90 px-7 pb-8 pt-9 text-ink shadow-[0_30px_60px_-30px_rgba(40,60,150,0.5)] sm:px-9"
                data-fresh={fresh}
                aria-label={`${t('ans.sourceN', { n: active })}: ${folio.document_title}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -right-3 -top-4 rounded-md border-2 border-stamp bg-white px-3 py-1 font-mono text-xs font-medium uppercase tracking-widest text-stamp"
                >
                  {stampLabel}
                </span>

                <header className="flex items-baseline justify-between gap-4 border-b border-ink pb-2 font-mono text-xs uppercase tracking-widest text-ink-soft">
                  <span className="min-w-0 truncate">{folio.document_title}</span>
                  {folio.page && <span className="shrink-0">{t('common.page')} {folio.page}</span>}
                </header>

                <p className="mt-6 font-mono text-xs uppercase tracking-widest text-faint">{t('ans.passage')}</p>
                <p aria-hidden="true" className="mt-2 font-mono text-faint">…</p>
                <blockquote className="my-2 border-l-4 border-stamp bg-mark/40 py-2 pl-4 pr-1 t-passage">
                  {highlightKeywords(folio.chunk, chat.question)}
                </blockquote>
                <p aria-hidden="true" className="font-mono text-faint">…</p>

                {onOpenSource && (
                  <button
                    type="button"
                    className="mt-6 inline-flex min-h-10 items-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-acid disabled:opacity-60"
                    onClick={() => onOpenSource(folio, chat.question)}
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="animate-spin" size={13} aria-hidden="true" /> : <ExternalLink size={13} aria-hidden="true" />}
                    {t('src.openOriginal')}{folio.page ? `, ${t('common.page').toLowerCase()} ${folio.page}` : ''}
                  </button>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

export function ReadingRoomSkeleton() {
  const { t } = useI18n()

  return (
    <div
      className="grid gap-x-14 gap-y-8 glass rounded-[40px] px-5 py-10 sm:px-10 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:px-14"
      role="status"
      aria-live="polite"
    >
      <div className="grid content-start gap-4">
        <span className="sr-only">{t('ans.reading')}</span>
        <p className="font-mono text-xs uppercase tracking-widest text-bone/60">/ {t('ans.reading')}</p>
        <div className="skeleton-room h-32 w-2/3 rounded-xl" />
        <div className="skeleton-room h-8 w-full rounded-lg" />
        <div className="skeleton-room h-8 w-[90%] rounded-lg" />
        <div className="skeleton-room h-8 w-[60%] rounded-lg" />
      </div>
      <div className="skeleton-room h-64 w-full rounded-md" />
    </div>
  )
}
