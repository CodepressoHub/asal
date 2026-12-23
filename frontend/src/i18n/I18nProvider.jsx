import { useEffect, useMemo, useState } from 'react'
import { I18nContext } from './context.js'
import { messages } from './messages.js'

const STORAGE_KEY = 'asal_lang'

function initialLang() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'ms') return stored
  } catch {
    // storage unavailable: fall through to the browser language
  }

  return (navigator.language || '').toLowerCase().startsWith('ms') ? 'ms' : 'en'
}

export default function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang === 'ms' ? 'ms-MY' : 'en'

    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // not persisted; the choice still applies to this visit
    }
  }, [lang])

  const value = useMemo(() => {
    function t(key, vars) {
      const template = messages[lang][key] ?? messages.en[key] ?? key
      return vars ? template.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? '')) : template
    }

    return { lang, setLang, t, locale: lang === 'ms' ? 'ms-MY' : 'en-GB' }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
