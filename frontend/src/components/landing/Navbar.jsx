import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { dashboardFor } from '../../utils/constants'
import { ChevronDown, Monitor, Moon, Sun, UserRound } from 'lucide-react'

const links = [['Features', 'features'], ['How it works', 'how-it-works'], ['Roles', 'roles'], ['FAQ', 'faq']]

export default function Navbar() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(() => window.localStorage.getItem('tuition-hub-theme') || 'system')
  const [themeOpen, setThemeOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('')
  const themeMenuRef = useRef(null)
  const name = user?.first_name || user?.email?.split('@')[0]

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => document.querySelector('.landing-page')?.setAttribute('data-theme', theme === 'system' ? (media.matches ? 'dark' : 'light') : theme)
    applyTheme()
    media.addEventListener?.('change', applyTheme)
    return () => media.removeEventListener?.('change', applyTheme)
  }, [theme])

  useEffect(() => {
    const onPointerDown = (event) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(event.target)) setThemeOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setThemeOpen(false)
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const sections = links.map(([, id]) => document.getElementById(id)).filter(Boolean)
    if (!('IntersectionObserver' in window)) return () => window.removeEventListener('scroll', onScroll)
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible) setActiveSection(visible.target.id)
    }, { rootMargin: '-22% 0px -62% 0px', threshold: [0, .2, .5] })
    sections.forEach((section) => observer.observe(section))
    return () => { window.removeEventListener('scroll', onScroll); observer.disconnect() }
  }, [])

  const changeTheme = (nextTheme) => {
    setTheme(nextTheme)
    window.localStorage.setItem('tuition-hub-theme', nextTheme)
    setThemeOpen(false)
  }
  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor

  return <header className={`landing-nav${scrolled ? ' is-scrolled' : ''}`}><div className="landing-container nav-inner">
    <Link className="landing-brand" to="/" aria-label="Tuition Hub home"><img src="/tuition-hub-logo.png" alt="Tuition Hub" /></Link>
    <button className="nav-toggle" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>
    <nav className={open ? 'nav-links is-open' : 'nav-links'} aria-label="Main navigation">
      {links.map(([label, id]) => <a key={id} className={activeSection === id ? 'is-active' : ''} aria-current={activeSection === id ? 'location' : undefined} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}
      <div className="nav-actions">
        <div className="theme-menu" ref={themeMenuRef}><button className="theme-trigger" onClick={() => setThemeOpen(!themeOpen)} aria-label="Choose color theme" aria-expanded={themeOpen} aria-haspopup="menu"><ThemeIcon size={17} /><ChevronDown size={13} /></button>
          {themeOpen && <div className="theme-dropdown" role="menu"><button className={theme === 'light' ? 'active' : ''} onClick={() => changeTheme('light')} role="menuitem"><Sun size={15} />Light</button><button className={theme === 'system' ? 'active' : ''} onClick={() => changeTheme('system')} role="menuitem"><Monitor size={15} />System</button><button className={theme === 'dark' ? 'active' : ''} onClick={() => changeTheme('dark')} role="menuitem"><Moon size={15} />Dark</button></div>}
        </div>
        {user ? <><span className="landing-user"><UserRound size={15} />Hi, {name}</span><Link className="landing-button landing-button-ghost" to={`/${user.role}/profile`}>Profile</Link><Link className="landing-button landing-button-primary" to={dashboardFor(user.role)}>Dashboard</Link></> : <><Link className="landing-button landing-button-ghost" to="/login">Log in</Link><Link className="landing-button landing-button-primary" to="/register">Get started</Link></>}
      </div>
    </nav>
  </div></header>
}
