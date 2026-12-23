import { useState } from 'react'
import { Check } from 'lucide-react'
import { lessons, learnText, practiceTasks } from '../../content/lessons.js'
import { useI18n } from '../../i18n/context.js'
import { useProgress } from '../../lib/useProgress.js'
import Certificate from './Certificate.jsx'
import LessonPlayer from './LessonPlayer.jsx'
import Practice from './Practice.jsx'

const primaryButton =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-acid disabled:bg-rule disabled:text-faint'

export default function LearnPage({ api }) {
  const { lang } = useI18n()
  const text = learnText[lang]
  const { progress, error, completeLesson, completeTask, issueCertificate } = useProgress(api)
  const [tab, setTab] = useState('lessons')
  const [lessonId, setLessonId] = useState(lessons[0].id)

  const lesson = lessons.find((l) => l.id === lessonId)
  const nextLesson = lessons[lessons.findIndex((l) => l.id === lessonId) + 1]
  const [lessonTitle, lessonSummary] = text.lessons[lesson.id]
  const doneCount = progress.lessons.length + progress.tasks.length
  const total = lessons.length + practiceTasks.length
  const unlocked = doneCount >= total
  const modules = [...new Set(lessons.map((l) => l.module))]

  const tabs = [
    ['lessons', text.lesson],
    ['practice', text.practice],
    ['certificate', text.certificate.title],
  ]

  return (
    <div className="mt-10 glass rounded-[32px] p-5 text-ink sm:p-9">
      <p className="max-w-2xl t-lead text-ink-soft">{text.intro}</p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label={text.title} className="flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <button
              type="button"
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`min-h-10 rounded-xl border px-4 font-mono text-xs uppercase tracking-widest transition-colors ${
                tab === id ? 'border-acid bg-acid text-white' : 'border-rule text-ink-soft hover:border-acid hover:text-acid'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="min-w-48">
          <p className="font-mono text-xs text-faint">
            {text.progress.replace('{done}', doneCount).replace('{total}', total)}
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-rule" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>
            <div className="h-full bg-acid transition-all" style={{ width: `${(doneCount / total) * 100}%` }} />
          </div>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-stamp-deep">{error}</p>}

      <div className="mt-8">
        {tab === 'lessons' && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <h2 className="t-h2 text-ink">{lessonTitle}</h2>
              <p className="mb-4 mt-1 text-ink-soft">{lessonSummary}</p>
              <LessonPlayer
                lesson={lesson}
                text={text}
                done={progress.lessons.includes(lesson.id)}
                onComplete={completeLesson}
                buttonClass={primaryButton}
              />
              {nextLesson && (
                <button type="button" className="mt-4 text-sm font-semibold text-stamp-deep underline underline-offset-4" onClick={() => setLessonId(nextLesson.id)}>
                  {text.next}
                </button>
              )}
            </div>
            <aside className="grid content-start gap-5">
              {modules.map((mod) => (
                <div key={mod}>
                  <h3 className="font-mono text-xs uppercase tracking-widest text-faint">{text.modules[mod]}</h3>
                  <ul className="mt-2">
                    {lessons
                      .filter((l) => l.module === mod)
                      .map((l) => (
                        <li key={l.id} className="border-t border-rule">
                          <button
                            type="button"
                            onClick={() => setLessonId(l.id)}
                            aria-current={l.id === lessonId ? 'true' : undefined}
                            className={`flex min-h-11 w-full items-center justify-between gap-2 py-2 text-left text-sm ${
                              l.id === lessonId ? 'font-semibold text-acid' : 'text-ink hover:text-acid'
                            }`}
                          >
                            {text.lessons[l.id][0]}
                            {progress.lessons.includes(l.id) && <Check size={16} className="shrink-0 text-ok" aria-label={text.watched} />}
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </aside>
          </div>
        )}

        {tab === 'practice' && <Practice text={text} progress={progress} completeTask={completeTask} />}

        {tab === 'certificate' && (
          <Certificate text={text} unlocked={unlocked} issueCertificate={issueCertificate} buttonClass={primaryButton} />
        )}
      </div>
    </div>
  )
}
