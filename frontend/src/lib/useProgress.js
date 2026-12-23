import { useCallback, useEffect, useState } from 'react'

const empty = { lessons: [], tasks: [], certificate: null }

/* Progress and the certificate live on the server (GET/POST /learn), so they cannot be edited in the browser. */
export function useProgress(api) {
  const [progress, setProgress] = useState(empty)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api('/learn')
      .then((state) => !cancelled && setProgress(state))
      .catch((exception) => !cancelled && setError(exception.message))
    return () => {
      cancelled = true
    }
  }, [api])

  const complete = useCallback(
    async (kind, item) => {
      try {
        setProgress(await api('/learn/complete', { method: 'POST', body: JSON.stringify({ kind, item }) }))
      } catch (exception) {
        setError(exception.message)
      }
    },
    [api],
  )

  const completeLesson = useCallback((id) => complete('lesson', id), [complete])
  const completeTask = useCallback((id) => complete('task', id), [complete])

  /* Returns the certificate, asking the server to issue it the first time. */
  const issueCertificate = useCallback(async () => {
    if (progress.certificate) return progress.certificate
    const state = await api('/learn/certificate', { method: 'POST' })
    setProgress(state)
    return state.certificate
  }, [api, progress.certificate])

  return { progress, error, completeLesson, completeTask, issueCertificate }
}
