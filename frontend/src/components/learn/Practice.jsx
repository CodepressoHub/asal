import { useState } from 'react'
import { Check } from 'lucide-react'
import { practiceTasks } from '../../content/lessons.js'

const field = 'w-full rounded-xl border border-rule bg-sheet px-4 py-3 text-base text-ink placeholder:text-faint'

/* In-memory mock screens. Nothing here calls the API. */
function AskMock({ m, onDone }) {
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(false)
  return (
    <div className="grid gap-3">
      <input className={field} value={q} placeholder={m.placeholder} onChange={(e) => setQ(e.target.value)} aria-label={m.placeholder} />
      <button
        type="button"
        disabled={!q.trim()}
        className="inline-flex min-h-11 w-fit items-center rounded-xl bg-ink px-6 text-sm font-semibold text-white hover:bg-acid disabled:bg-rule disabled:text-faint"
        onClick={() => {
          setShown(true)
          onDone()
        }}
      >
        {m.ask}
      </button>
      {shown && (
        <div className="rounded-xl border border-rule bg-sheet p-4 text-sm text-ink">
          <p>{m.answer}</p>
          <p className="mt-2 font-mono text-xs text-faint">[1] {m.citation}</p>
        </div>
      )}
    </div>
  )
}

function DocumentsMock({ m, onDone }) {
  const [docs, setDocs] = useState([])
  return (
    <div className="grid gap-3">
      <button
        type="button"
        className="inline-flex min-h-11 w-fit items-center rounded-xl bg-ink px-6 text-sm font-semibold text-white hover:bg-acid"
        onClick={() => {
          setDocs([m.newDoc])
          onDone()
        }}
      >
        {m.upload}
      </button>
      <ul className="rounded-xl border border-rule bg-sheet text-sm text-ink">
        {docs.length ? (
          docs.map((d) => (
            <li key={d} className="flex justify-between gap-3 p-4">
              <span>{d}</span>
              <span className="text-ok">● {m.ready}</span>
            </li>
          ))
        ) : (
          <li className="p-4 text-faint">{m.empty}</li>
        )}
      </ul>
    </div>
  )
}

function HistoryMock({ m, onDone }) {
  const [open, setOpen] = useState('')
  return (
    <div className="grid gap-3">
      <ul className="rounded-xl border border-rule bg-sheet text-sm text-ink">
        {m.history.map((item) => (
          <li key={item} className="border-b border-rule last:border-b-0">
            <button
              type="button"
              className="min-h-11 w-full px-4 text-left hover:bg-rule/40"
              onClick={() => {
                setOpen(item)
                onDone()
              }}
            >
              {item}
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <p className="text-sm text-ink-soft">
          {m.opened}
          {open}
        </p>
      )}
    </div>
  )
}

function PoliciesMock({ m, onDone }) {
  const [checked, setChecked] = useState({})
  return (
    <ul className="rounded-xl border border-rule bg-sheet text-sm text-ink">
      {m.checklist.map((item, i) => (
        <li key={item} className="border-b border-rule last:border-b-0">
          <label className="flex min-h-12 cursor-pointer items-start gap-3 p-4">
            <input
              type="checkbox"
              className="mt-0.5 size-4.5 shrink-0 accent-acid"
              checked={Boolean(checked[i])}
              onChange={() => {
                setChecked({ ...checked, [i]: !checked[i] })
                onDone()
              }}
            />
            <span className={checked[i] ? 'text-faint line-through' : ''}>{item}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}

const mocks = { ask: AskMock, documents: DocumentsMock, history: HistoryMock, policies: PoliciesMock }

export default function Practice({ text, progress, completeTask }) {
  return (
    <div>
      <p className="max-w-2xl t-lead text-ink-soft">{text.practiceIntro}</p>
      <ol className="mt-6 grid gap-6">
        {practiceTasks.map((id, index) => {
          const Mock = mocks[id]
          const done = progress.tasks.includes(id)
          const [title, hint] = text.tasks[id]
          return (
            <li key={id} className="rounded-2xl border border-rule p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="t-h3 text-ink">
                  <span className="mr-2 font-mono text-xs text-stamp">{index + 1}</span>
                  {title}
                </h3>
                {done && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok">
                    <Check size={16} aria-hidden="true" /> {text.practiceDone}
                  </span>
                )}
              </div>
              <p className="mb-4 mt-1 text-sm text-ink-soft">{hint}</p>
              <Mock m={text.mock} onDone={() => completeTask(id)} />
            </li>
          )
        })}
      </ol>
    </div>
  )
}
