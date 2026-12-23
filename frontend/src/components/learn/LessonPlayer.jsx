import { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { useI18n } from '../../i18n/context.js'

/*
  Plays public/learn/<id>.webm (made by scripts/record/record.mjs) with captions from public/learn/<id>.<lang>.vtt.
  A lesson completes at 90% watched, or by the manual button while videos are
  still being recorded.
*/
export default function LessonPlayer({ lesson, text, done, onComplete, buttonClass }) {
  const { lang } = useI18n()
  const [missingId, setMissingId] = useState('')
  const missing = missingId === lesson.id
  const sent = useRef(new Set()) // timeupdate fires many times past 90%: send once per lesson
  const base = lesson.video.replace(/\.\w+$/, '')

  return (
    <div>
      {missing ? (
        <p className="grid aspect-video place-items-center rounded-2xl border border-rule bg-sheet p-6 text-center text-sm text-ink-soft">
          {text.videoMissing}
        </p>
      ) : (
        <video
          key={lesson.id}
          className="aspect-video w-full rounded-2xl bg-black"
          controls
          preload="metadata"
          onTimeUpdate={(event) => {
            const v = event.currentTarget
            if (!done && !sent.current.has(lesson.id) && v.duration && v.currentTime / v.duration >= 0.9) {
              sent.current.add(lesson.id)
              onComplete(lesson.id)
            }
          }}
        >
          <source src={lesson.video} type="video/webm" onError={() => setMissingId(lesson.id)} />
          <track kind="captions" src={`${base}.en.vtt`} srcLang="en" label="English" default={lang === 'en'} />
          <track kind="captions" src={`${base}.ms.vtt`} srcLang="ms" label="Bahasa Melayu" default={lang === 'ms'} />
        </video>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {done ? (
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ok">
            <Check size={16} aria-hidden="true" /> {text.watched}
          </span>
        ) : (
          <button type="button" className={buttonClass} onClick={() => onComplete(lesson.id)}>
            {text.markDone}
          </button>
        )}
        <span className="font-mono text-xs text-faint">{text.minutes.replace('{n}', lesson.minutes)}</span>
      </div>
    </div>
  )
}
