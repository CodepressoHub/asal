import { useState } from 'react'
import { ArrowRight, Boxes, Check, CircleAlert, ExternalLink, GitMerge, Lightbulb, Minus, Plus, Quote, ScanText, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { REPO_URL, STACK, aboutContent } from '../../content/about.js'
import { useI18n } from '../../i18n/context.js'

const pill = 'inline-flex rounded-full bg-[#2f6df6] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white'
const solidLink =
  'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#2f6df6] px-6 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#2158d6]'

function usePublicCopy() {
  const { lang } = useI18n()
  return aboutContent[lang]
}

export function PublicNav({ page }) {
  const { nav } = usePublicCopy()

  return (
    <nav aria-label={nav.label} className="flex items-center gap-1 sm:gap-3">
      {[
        ['home', '#/'],
        ['about', '#/about'],
        ['start', '#/get-to-know'],
      ].map(([id, href]) => (
        <a
          key={id}
          href={href}
          aria-current={page === id ? 'page' : undefined}
          className={`inline-flex min-h-10 items-center border-b-2 px-3 text-sm font-medium no-underline transition-colors sm:px-4 ${
            page === id ? 'border-[#2f6df6] text-[#2f6df6]' : 'border-transparent text-[#444] hover:text-[#2f6df6]'
          }`}
        >
          {nav[id]}
        </a>
      ))}
    </nav>
  )
}

export function Badge() {
  const { badge } = usePublicCopy()

  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-[#cfdcff] bg-[#f3f6ff] px-3 py-1 text-xs font-medium text-[#1e3fa8]">
      <span aria-hidden="true" className="size-2 rounded-full bg-[#2f6df6] shadow-[0_0_0_3px_rgba(47,109,246,0.25)]" />
      {badge}
    </p>
  )
}

/** The retrieval pipeline and technology names, shown on the landing page. */
const chipIcons = [Sparkles, Search, Boxes, GitMerge, Quote, ScanText]

/** Technology chips under the landing headline, each a way into Get to know. */
export function TechChips() {
  const { tech } = usePublicCopy()

  return (
    <ul className="mt-6 flex max-w-xl flex-wrap gap-2" aria-label={tech.titleA + tech.titleB}>
      {tech.chips.map((chip, index) => {
        const Icon = chipIcons[index] || Sparkles
        return (
          <li key={chip}>
            <a
              href="#/get-to-know"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2f6df6] px-3.5 text-sm font-semibold text-white no-underline shadow-[0_1px_0_rgba(0,0,0,0.06)] transition-colors hover:bg-[#2158d6]"
            >
              <Icon size={14} strokeWidth={2} aria-hidden="true" />
              {chip}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/* One English question against a Malay passage: keyword, semantic and hybrid side by side. */
function SemanticDemo({ standalone = false }) {
  const { tech } = usePublicCopy()
  const { demo } = tech
  const [mode, setMode] = useState('keyword')
  const [label, verdict, detail] = demo.modes[mode]
  const found = mode !== 'keyword'
  const strength = { keyword: '4%', semantic: '78%', hybrid: '94%' }[mode]

  return (
    <div className={`rounded-[24px] p-5 text-[#1a1a1a] sm:p-7 ${standalone ? "landing-card" : "mt-10 bg-white"}`}>
      <p className="eyebrow">{demo.eyebrow}</p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={demo.eyebrow}>
        {Object.entries(demo.modes).map(([key, [name]]) => (
          <button
            type="button"
            key={key}
            aria-pressed={mode === key}
            onClick={() => setMode(key)}
            className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
              mode === key ? 'border-[#2f6df6] bg-[#2f6df6] text-white' : 'border-[#e5e5e5] text-[#333] hover:border-[#9db9ff] hover:bg-[#f3f6ff]'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#ececec] bg-[#fafafa] p-4">
          <p className="text-xs text-[#777]">EN</p>
          <p className="mt-1 text-lg text-[#1a1a1a]">“{demo.question}”</p>
        </div>
        <div className={`rounded-2xl border p-4 transition-colors ${found ? 'border-[#9db9ff] bg-[#f3f6ff]' : 'border-dashed border-[#e0e0e0] bg-white opacity-60'}`}>
          <p className="flex items-center justify-between gap-2 text-xs text-[#777]">
            <span className="truncate">BM · {demo.doc}</span>
            {found && <span className="shrink-0 rounded-md bg-[#dbe6ff] px-1.5 font-medium text-[#1e3fa8]">{mode === 'hybrid' ? '#1' : '✓'}</span>}
          </p>
          <p className="mt-1 text-base text-[#1a1a1a]">{demo.passage}</p>
        </div>
      </div>

      <div className="mt-5" aria-live="polite">
        <p className="flex flex-wrap items-baseline justify-between gap-2">
          <span className={`text-lg font-semibold ${found ? 'text-[#1e3fa8]' : 'text-[#c92a2a]'}`}>
            {label}: {verdict}
          </span>
          <span className="text-xs text-[#777]">{demo.meter}</span>
        </p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#f1f1f1]" aria-hidden="true">
          <div className={`h-full rounded-full transition-[width] duration-500 ${found ? 'bg-[#2f6df6]' : 'bg-[#e0e0e0]'}`} style={{ width: strength }} />
        </div>
        <p className="mt-3 max-w-3xl text-sm text-[#555]">{detail}</p>
        <p className="mt-3 text-xs text-[#888]">{demo.note}</p>
      </div>
    </div>
  )
}

export function TechStrip() {
  const { tech } = usePublicCopy()

  return (
    <section data-reveal className="relative mt-16 overflow-hidden rounded-[28px] bg-[#0e1a3d] p-6 text-white sm:p-10" aria-labelledby="tech-title">
      <p className="relative text-xs font-semibold uppercase tracking-wide text-[#8fb2ff]">{tech.eyebrow.replace(/^\/\s*/, '')}</p>
      <h2 id="tech-title" className="relative mt-2 max-w-[24ch] text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
        <span className="rounded-lg bg-[#2f6df6] px-1.5 text-white [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">{tech.titleA}</span>
        {tech.titleB}
      </h2>
      <p className="relative mt-4 max-w-2xl text-base text-white/70">{tech.body}</p>

      <ol className="relative mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {tech.steps.map(([title, body], index) => (
          <li key={title} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-colors hover:border-[#8fb2ff]/50">
            <span className="inline-grid size-7 place-items-center rounded-lg bg-[#2f6df6] text-xs font-bold text-white">{index + 1}</span>
            <h3 className="mt-3 text-base font-semibold text-white">{title}</h3>
            <p className="mt-1 text-sm text-white/60">{body}</p>
          </li>
        ))}
      </ol>

      <SemanticDemo />

      <dl className="relative mt-10 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {STACK.map(([group, items]) => (
          <div key={group} className="border-t border-white/10 pt-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#8fb2ff]/80">{group}</dt>
            <dd className="mt-3 flex flex-wrap gap-2">
              {items.map((item) => (
                <span key={item} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-white/80">{item}</span>
              ))}
            </dd>
          </div>
        ))}
      </dl>

      <a
        href="#/get-to-know"
        className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-[#2f6df6] px-6 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#5b8cf8]"
      >
        {tech.more} <ArrowRight size={18} aria-hidden="true" />
      </a>
    </section>
  )
}

/* Splits a title so one phrase gets the lime marker. Falls back to plain text. */
function Marked({ text, mark }) {
  const at = mark ? text.indexOf(mark) : -1
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <span className="em">{mark}</span>
      {text.slice(at + mark.length)}
    </>
  )
}

function PageHeader({ label, title, mark, lead, children }) {
  return (
    <header className="mt-12">
      <p className={`${pill} anim-rise`}>{label.replace(/^\/\s*/, '')}</p>
      <h1 className="anim-rise mt-4 t-hero max-w-[18ch] text-ink" style={{ "--d": "0.12s" }}>
        <Marked text={title} mark={mark} />
      </h1>
      <p className="anim-rise mt-6 max-w-2xl t-lead text-ink-soft" style={{ "--d": "0.25s" }}>{lead}</p>
      <div className="anim-rise" style={{ "--d": "0.4s" }}>{children}</div>
    </header>
  )
}

function SectionTitle({ children }) {
  return <h2 className="text-3xl font-semibold tracking-tight text-ink">{children}</h2>
}

function Steps({ items, columns }) {
  return (
    <ol data-stagger className={`mt-8 grid gap-4 ${columns}`}>
      {items.map(([title, body], index) => (
        <li key={title} className="rounded-[20px] landing-card p-5">
          <span className="inline-grid size-8 place-items-center rounded-lg bg-[#2f6df6] text-sm font-bold text-white">{index + 1}</span>
          <h3 className="mt-3 text-base font-semibold text-ink">{title}</h3>
          <p className="mt-1 text-sm text-ink-soft">{body}</p>
        </li>
      ))}
    </ol>
  )
}

function StackBand({ title }) {
  return (
    <section data-reveal className="mt-16 rounded-[28px] bg-[#0e1a3d] p-6 text-white sm:p-10">
      <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
      <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {STACK.map(([group, items]) => (
          <div key={group} className="border-t border-white/10 pt-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#8fb2ff]">{group}</dt>
            <dd className="mt-3 flex flex-wrap gap-2">
              {items.map((item) => (
                <span key={item} className="rounded-lg border border-white/15 px-2.5 py-1 text-sm text-white/85">{item}</span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function AboutPage() {
  const { about } = usePublicCopy()
  const whyIcons = [CircleAlert, Lightbulb]

  return (
    <article className="rise pb-10">
      <PageHeader label={about.eyebrow} title={about.title} mark={about.titleMark} lead={about.lead}>
        <div className="mt-6">
          <Badge />
        </div>
        <TechChips />
      </PageHeader>

      <ul data-stagger className="mt-12 grid gap-4 md:grid-cols-2">
        {about.why.map(([title, body], index) => {
          const Icon = whyIcons[index] || Lightbulb
          return (
            <li key={title} className="rounded-[20px] landing-card p-6">
              <span aria-hidden="true" className="inline-grid size-10 place-items-center rounded-xl bg-[#2f6df6] text-white">
                <Icon size={18} strokeWidth={2} />
              </span>
              <h2 className="mt-4 text-xl font-semibold text-ink">{title}</h2>
              <p className="mt-2 text-base text-ink-soft">{body}</p>
            </li>
          )
        })}
      </ul>

      <div data-stagger className="mt-16 grid gap-4 lg:grid-cols-2">
        {[
          [about.worksTitle, about.works, true],
          [about.notTitle, about.not, false],
        ].map(([title, items, works]) => (
          <section key={title} className="rounded-[20px] landing-card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-ink">{title}</h2>
            <ul className="mt-5 grid gap-3">
              {items.map((item) => (
                <li key={item} className="flex gap-3 border-t border-[#f0f0f0] pt-3 text-base text-ink-soft">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${works ? 'bg-[#2f6df6] text-white' : 'border border-[#d4d4d4] text-[#999]'}`}
                  >
                    {works ? <Check size={12} strokeWidth={3} /> : <Minus size={12} strokeWidth={3} />}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <StackBand title={about.stackTitle} />

      <section data-reveal className="mt-16 rounded-[20px] landing-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="inline-grid size-10 place-items-center rounded-xl bg-[#2f6df6] text-white">
            <ShieldCheck size={18} strokeWidth={2} />
          </span>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">{about.safetyTitle}</h2>
        </div>
        <ul className="mt-5 grid max-w-3xl gap-3">
          {about.safety.map((item) => (
            <li key={item} className="border-t border-[#f0f0f0] pt-3 text-base text-ink-soft">{item}</li>
          ))}
        </ul>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className={`${solidLink} mt-6`}>
          {about.source} <ExternalLink size={16} aria-hidden="true" />
        </a>
      </section>
    </article>
  )
}

export function GetToKnowPage({ onSignup }) {
  const { start, tech } = usePublicCopy()

  return (
    <article className="rise pb-10">
      <PageHeader label={start.eyebrow} title={start.title} mark={start.titleMark} lead={start.lead}>
        <TechChips />
      </PageHeader>

      <Steps items={tech.steps} columns="sm:grid-cols-2 lg:grid-cols-3" />

      <section data-reveal className="mt-16">
        <SectionTitle>{start.searchTitle}</SectionTitle>
        <ul data-stagger className="mt-6 grid gap-4 md:grid-cols-3">
          {start.search.map(([title, body], index) => {
            const featured = index === start.search.length - 1
            return (
              <li
                key={title}
                className={`rounded-[20px] p-6 ${featured ? 'bg-[#0e1a3d] text-white' : 'landing-card'}`}
              >
                <h3 className={`text-lg font-semibold ${featured ? 'text-[#8fb2ff]' : 'text-ink'}`}>{title}</h3>
                <p className={`mt-2 text-base ${featured ? 'text-white/75' : 'text-ink-soft'}`}>{body}</p>
              </li>
            )
          })}
        </ul>
        <div data-reveal className="mt-4 [&>div]:mt-0">
          <SemanticDemo standalone />
        </div>
      </section>

      <section data-reveal className="mt-16">
        <SectionTitle>{start.termsTitle}</SectionTitle>
        <dl data-stagger className="mt-6 grid gap-4 sm:grid-cols-2">
          {start.terms.map(([term, meaning]) => (
            <div key={term} className="rounded-[20px] landing-card p-5">
              <dt>
                <span className="inline-flex rounded-full bg-[#2f6df6] px-3 py-1 text-sm font-semibold text-white">{term}</span>
              </dt>
              <dd className="mt-3 text-base text-ink-soft">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section data-reveal className="mt-16">
        <SectionTitle>{start.tryTitle}</SectionTitle>
        <Steps items={start.tryIt} columns="sm:grid-cols-2 lg:grid-cols-4" />
        <button type="button" className={`${solidLink} mt-6`} onClick={onSignup}>
          {start.cta} <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>

      <section data-reveal className="mt-16">
        <SectionTitle>{start.faqTitle}</SectionTitle>
        <div data-stagger className="mt-6 grid max-w-3xl gap-3">
          {start.faq.map(([question, answer]) => (
            <details key={question} className="group rounded-[20px] landing-card p-5 open:border-[#9db9ff]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {question}
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-[#f4f4f4] text-[#111] transition-transform group-open:rotate-45 group-open:bg-[#2f6df6] group-open:text-white">
                  <Plus size={15} strokeWidth={2.2} />
                </span>
              </summary>
              <p className="mt-3 text-base text-ink-soft">{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </article>
  )
}
