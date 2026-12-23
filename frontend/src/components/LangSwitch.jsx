import { useI18n } from '../i18n/context.js'

const options = [
  ['en', 'EN', 'English'],
  ['ms', 'BM', 'Bahasa Melayu'],
]

/** A two-way language toggle. BM is Bahasa Melayu (Malaysia). */
export default function LangSwitch() {
  const { lang, setLang, t } = useI18n()

  return (
    <div role="group" aria-label={t('lang.label')} className="flex rounded-xl border border-bone/25 p-0.5">
      {options.map(([code, short, full]) => (
        <button
          type="button"
          key={code}
          lang={code === 'ms' ? 'ms' : 'en'}
          aria-pressed={lang === code}
          aria-label={full}
          title={full}
          onClick={() => setLang(code)}
          className={`min-h-9 min-w-10 rounded-lg px-3 font-mono text-xs font-medium uppercase tracking-widest transition-colors ${
            lang === code ? 'bg-ink text-white' : 'text-bone/70 hover:text-bone'
          }`}
        >
          {short}
        </button>
      ))}
    </div>
  )
}
