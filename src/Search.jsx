import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import pages from './pages.json'
import vids from './videos.json'
import vtitles from './videoTitles.json'
import { NAV_TREE } from './site'

const TITLES = {}
NAV_TREE.forEach((g) => g.items.forEach(([s, t]) => { TITLES[s] = { t, g: g.label } }))
TITLES.contact_us = { t: 'Contact us', g: 'Contact' }

// one searchable record per page: its title, its headings and its text
const INDEX = Object.keys(TITLES).filter((s) => pages[s]).map((s) => {
  const heads = [], body = []
  const walk = (b) => {
    if (b.t === 'h' || b.t === 'note') heads.push(b.x)
    else if (b.t === 'p') body.push(b.x)
    else if (b.t === 'ul') body.push(...b.i)
    else if (b.t === 'table') b.r.forEach((r) => body.push(r.join(' ')))
    else if (b.t === 'figs') b.f.forEach((f) => f.c && body.push(f.c))
    else if (b.t === 'awards') b.years.forEach((y) => { heads.push(y.year); y.groups.forEach((g) => g.people.forEach((p) => body.push(p.c + ' ' + y.year))) })
  }
  pages[s].blocks.forEach(walk)
  ;(vids[s] || []).forEach((u) => { const t = vtitles[u.split('/embed/')[1]?.split('?')[0]]; if (t) body.push(t) })
  return { slug: s, title: TITLES[s].t, group: TITLES[s].g, heads: heads.join(' \n '), body }
})

const norm = (s) => s.toLowerCase()
function run(q) {
  const terms = norm(q).split(/\s+/).filter((t) => t.length > 1)
  if (!terms.length) return []
  const out = []
  for (const p of INDEX) {
    const T = norm(p.title), H = norm(p.heads), B = p.body.map(norm)
    let score = 0, ok = true, snip = ''
    for (const t of terms) {
      let s = 0
      if (T.includes(t)) s += 10
      if (H.includes(t)) s += 4
      const hit = B.findIndex((b) => b.includes(t))
      if (hit >= 0) { s += 2 + Math.min(3, B.filter((b) => b.includes(t)).length * 0.3); if (!snip) snip = p.body[hit] }
      if (!s) { ok = false; break }
      score += s
    }
    if (!ok) continue
    if (!snip) snip = p.heads.split(' \n ').find((h) => terms.some((t) => norm(h).includes(t))) || ''
    out.push({ ...p, score, snip })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8)
}
const clip = (s, q) => {
  if (s.length <= 140) return s
  const i = Math.max(0, norm(s).indexOf(norm(q).split(/\s+/)[0]) - 40)
  return (i ? '… ' : '') + s.slice(i, i + 140) + ' …'
}

export default function Search({ onClose }) {
  const [q, setQ] = useState(''), [i, setI] = useState(0)
  const res = useMemo(() => run(q), [q])
  const nav = useNavigate(), inp = useRef(), box = useRef()
  useEffect(() => { inp.current?.focus(); document.body.classList.add('lock'); return () => document.body.classList.remove('lock') }, [])
  useEffect(() => setI(0), [q])
  const go = (r) => { onClose(); nav('/page/' + r.slug) }
  const key = (e) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(res.length - 1, x + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
    else if (e.key === 'Enter' && res[i]) go(res[i])
    else if (e.key === 'Tab') { const f = [...box.current.querySelectorAll('input,a,button')]; const k = f.indexOf(document.activeElement); if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus() } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus() } }
  }
  return (
    <div className="srch" role="dialog" aria-modal="true" aria-label="Search the site" onClick={onClose} onKeyDown={key}>
      <div className="srch-box" ref={box} onClick={(e) => e.stopPropagation()}>
        <div className="srch-in">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, fees, names, events" aria-label="Search" aria-controls="srch-list" autoComplete="off" spellCheck="false" />
          <button onClick={onClose} aria-label="Close search">Esc</button>
        </div>
        <ul id="srch-list" role="listbox" aria-live="polite">
          {q.trim().length > 1 && !res.length && <li className="srch-none">No pages match “{q}”. Try a shorter word.</li>}
          {res.map((r, k) => (
            <li key={r.slug} role="option" aria-selected={k === i}>
              <Link to={'/page/' + r.slug} className={k === i ? 'on' : ''} onClick={(e) => { e.preventDefault(); go(r) }} onMouseEnter={() => setI(k)}>
                <b>{r.title}</b><small>{r.group}</small>
                {r.snip && <span>{clip(r.snip, q)}</span>}
              </Link>
            </li>
          ))}
          {q.trim().length < 2 && <li className="srch-hint">Type a name, a class or a topic, like “fee”, “library” or “Class X”.</li>}
        </ul>
      </div>
    </div>
  )
}
