import { useEffect, useState } from 'react'

/* The three public pages live in the URL hash, so they can be linked without a router. */
const PAGES = { '#/about': 'about', '#/get-to-know': 'start' }

const read = () => PAGES[window.location.hash] || 'home'

export function useHashPage() {
  const [page, setPage] = useState(read)

  useEffect(() => {
    function onChange() {
      setPage(read())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }

    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return page
}
