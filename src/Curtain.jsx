import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// Page transition: a three-band curtain (blue, maroon, cream, the facade colours) sweeps up to cover the page,
// the route changes underneath it, then it sweeps away to reveal the new page.
export default function Curtain() {
  const nav = useNavigate(), loc = useLocation()
  const [phase, setPhase] = useState('idle')
  const busy = useRef(false), timers = useRef([])
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  useEffect(() => {
    if (reduced) return
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest && e.target.closest('a[href]')
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin) return
      if (url.pathname === location.pathname && url.hash) return      // in-page anchors
      if (url.pathname === location.pathname) { e.preventDefault(); return }
      if (busy.current) { e.preventDefault(); return }
      e.preventDefault(); busy.current = true
      setPhase('cover')
      later(() => nav(url.pathname + url.search + url.hash), 560)
    }
    document.addEventListener('click', onClick, true)
    return () => { document.removeEventListener('click', onClick, true); timers.current.forEach(clearTimeout) }
  }, [])

  // the route actually changed: uncover (also plays, quickly, for browser back and forward)
  useEffect(() => {
    if (reduced) return
    setPhase('reveal')
    later(() => { setPhase('idle'); busy.current = false }, 820)
  }, [loc.pathname])

  if (reduced) return null
  return (
    <div className={'curtain ' + phase} aria-hidden="true">
      <i /><i /><i />
      <span><img src="/img/logo.gif" alt="" width="56" height="56" /></span>
    </div>
  )
}
