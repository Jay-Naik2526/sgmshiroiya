import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { NAV_TREE, TOP_LINKS } from './site'

export default function SiteHeader({ solid = true }) {
  const [open, setOpen] = useState(null)   // desktop dropdown
  const [menu, setMenu] = useState(false)  // mobile sheet
  const [exp, setExp] = useState(null)     // mobile expanded group
  const loc = useLocation(), bar = useRef()
  const [hide, setHide] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const f = () => { const y = window.scrollY; setHide(y > 160 && y > last + 4 ? true : y < last - 4 ? false : hide); last = y }
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f)
  }, [])
  useEffect(() => { setMenu(false); setOpen(null) }, [loc.pathname])
  useEffect(() => { document.body.classList.toggle('lock', menu); return () => document.body.classList.remove('lock') }, [menu])
  useEffect(() => { const m = matchMedia('(min-width: 980px)'); const f = () => m.matches && setMenu(false); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  useEffect(() => {
    const off = (e) => { if (bar.current && !bar.current.contains(e.target)) setOpen(null) }
    const esc = (e) => e.key === 'Escape' && (setOpen(null), setMenu(false))
    addEventListener('pointerdown', off); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', esc) }
  }, [])
  return (
    <>
      <header className={'bar' + (solid ? ' solid' : '') + (hide && !menu && open === null ? ' away' : '')} ref={bar}>
        <Link className="brand" to="/">
          <img src="/img/logo.gif" alt="" width="40" height="40" />
          <span><b>SGM Shiroiya</b><small>English School, Navsari</small></span>
        </Link>
        <nav className="links" aria-label="Primary">
          {NAV_TREE.map((g, i) => (
            <div className="dd" key={g.label} onMouseEnter={() => matchMedia('(hover: hover)').matches && setOpen(i)} onMouseLeave={() => setOpen(null)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen((o) => (o === i ? null : o)) }}>
              <button aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{g.label}<i aria-hidden="true" /></button>
              <ul className={'menu' + (open === i ? ' show' : '')}>
                {g.items.map(([s, t]) => <li key={s}><Link to={'/page/' + s}>{t}</Link></li>)}
              </ul>
            </div>
          ))}
          {TOP_LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
          <Link className="cta-link" to="/page/admission_policy">Admissions</Link>
        </nav>
        <button className="burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}><i /><i /></button>
      </header>
      <div className={'sheet' + (menu ? ' open' : '')} aria-hidden={!menu}>
        <div className="sheet-in">
          <Link to="/" tabIndex={menu ? 0 : -1} className="s-top">Home</Link>
          {NAV_TREE.map((g, i) => (
            <div className="s-group" key={g.label}>
              <button tabIndex={menu ? 0 : -1} aria-expanded={exp === i} onClick={() => setExp(exp === i ? null : i)}>{g.label}<i aria-hidden="true" /></button>
              <ul className={exp === i ? 'show' : ''}>
                {g.items.map(([s, t]) => <li key={s}><Link tabIndex={menu && exp === i ? 0 : -1} to={'/page/' + s}>{t}</Link></li>)}
              </ul>
            </div>
          ))}
          <Link to="/page/contact_us" tabIndex={menu ? 0 : -1} className="s-top">Contact</Link>
          <Link to="/page/admission_policy" tabIndex={menu ? 0 : -1} className="s-cta">Admissions</Link>
        </div>
      </div>
    </>
  )
}
