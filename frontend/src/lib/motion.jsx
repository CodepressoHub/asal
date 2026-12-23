import { useEffect, useRef, useState } from 'react'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Scroll reveals for the public pages. Marks the page `motion-ok`, then adds `is-in`
 * to every [data-reveal] element while it is in view and removes it once the element
 * is fully off screen, so the animation plays again when scrolling back up. Children of a [data-stagger]
 * element get an index (--i) so they can arrive one after another.
 * Renders nothing; with reduced motion it does nothing, so content stays visible.
 */
export function RevealObserver({ page }) {
  useEffect(() => {
    if (reduced() || !('IntersectionObserver' in window)) return undefined
    const root = document.querySelector('.landing')
    if (!root) return undefined
    root.classList.add('motion-ok')
    root.querySelectorAll('[data-stagger]').forEach((list) => {
      Array.from(list.children).forEach((child, index) => child.style.setProperty('--i', index))
    })
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.12) entry.target.classList.add('is-in')
          else if (!entry.isIntersecting) entry.target.classList.remove('is-in')
        })
      },
      { threshold: [0, 0.12], rootMargin: '0px 0px -8% 0px' },
    )
    root.querySelectorAll('[data-reveal], [data-stagger]').forEach((element) => observer.observe(element))
    return () => {
      observer.disconnect()
      root.classList.remove('motion-ok')
    }
  }, [page])
  return null
}

/** A number that counts up from zero once, shortly after the page loads. */
export function CountUp({ to, delay = 900, duration = 1100 }) {
  const [value, setValue] = useState(reduced() ? to : 0)
  const frame = useRef(0)
  useEffect(() => {
    if (reduced()) return undefined
    let start = 0
    const tick = (now) => {
      start ||= now
      const progress = Math.min((now - start) / duration, 1)
      setValue(Math.round(to * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame.current = requestAnimationFrame(tick)
    }
    const timer = setTimeout(() => { frame.current = requestAnimationFrame(tick) }, delay)
    return () => { clearTimeout(timer); cancelAnimationFrame(frame.current) }
  }, [to, delay, duration])
  return <>{value}</>
}
