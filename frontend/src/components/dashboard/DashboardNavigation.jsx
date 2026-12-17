import { Link } from 'react-router-dom'
import { Monitor, Moon, Sun, LogOut } from 'lucide-react'
import { Icon, Button } from '../ui'
import { BRAND_NAME } from '../../utils/constants'

export const roleNavigation = {
  admin: {
    label: 'Admin workspace',
    links: [
      ['Dashboard', 'dashboard', 'home'],
      ['Teachers', 'teachers', 'users'],
      ['Students', 'students', 'users'],
      ['Courses', 'courses', 'book'],
      ['Batches', 'batches', 'calendar'],
      ['Enrollments', 'enrollments', 'clipboard'],
      ['Fees', 'fees', 'wallet'],
      ['Payments', 'payments', 'chart'],
      ['Notices', 'notices', 'bell'],
    ],
  },
  teacher: {
    label: 'Teacher workspace',
    links: [
      ['Dashboard', 'dashboard', 'home'],
      ['My batches', 'batches', 'calendar'],
      ['Attendance', 'attendance', 'clipboard'],
      ['Exams', 'exams', 'award'],
      ['Notices', 'notices', 'bell'],
    ],
  },
  student: {
    label: 'Student workspace',
    links: [
      ['Dashboard', 'dashboard', 'home'],
      ['My batches', 'batches', 'book'],
      ['Timetable', 'timetable', 'calendar'],
      ['Attendance', 'attendance', 'clipboard'],
      ['Fees & payments', 'fees', 'wallet'],
      ['Results', 'results', 'award'],
      ['Notices', 'notices', 'bell'],
      ['Settings', 'settings', 'lock'],
    ],
  },
}

const displayName = (user) => {
  const full = `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
  return full || user?.email?.split('@')[0] || 'User'
}

export function DashboardSidebar({ role, user, mobileOpen, setMobileOpen, activePath, onLogout, themePreference, onChangeTheme }) {
  const config = roleNavigation[role]
  return <aside className={`dashboard-sidebar ${mobileOpen ? 'open' : ''}`}>
    <div className="brand">
      <Link to={`/${role}/dashboard`} className="brand-link" onClick={() => setMobileOpen(false)}>
        <span className="brand-mark">✦</span>
        <div>
          <strong>{BRAND_NAME}</strong>
          <small>{user?.center?.name || config.label}</small>
        </div>
      </Link>
      <button className="sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation">×</button>
    </div>
    <p className="side-label">{config.label}</p>
    <nav aria-label={`${role} navigation`}>
      {config.links.map(([label, path, icon]) => (
        <Link className={activePath === path ? 'selected' : ''} key={path} to={`/${role}/${path}`} onClick={() => setMobileOpen(false)}>
          <Icon name={icon} size={17} />
          <span>{label}</span>
        </Link>
      ))}
      <Link className={activePath === 'profile' ? 'selected' : ''} to={`/${role}/profile`} onClick={() => setMobileOpen(false)}>
        <Icon name="user" size={17} />
        <span>Profile</span>
      </Link>
      <a className="sidebar-view-site" href="/" target="_blank" rel="noreferrer" onClick={() => setMobileOpen(false)}>
        <Icon name="eye" size={17} />
        <span>Landing site</span>
      </a>
    </nav>
    <div className="sidebar-bottom">
      {onChangeTheme && (
        <div className="sidebar-theme-switch" role="group" aria-label="Color theme">
          <button type="button" className={themePreference === 'light' ? 'active' : ''} onClick={() => onChangeTheme('light')} title="Light theme" aria-label="Light theme"><Sun size={14} /></button>
          <button type="button" className={themePreference === 'system' ? 'active' : ''} onClick={() => onChangeTheme('system')} title="System theme" aria-label="System theme"><Monitor size={14} /></button>
          <button type="button" className={themePreference === 'dark' ? 'active' : ''} onClick={() => onChangeTheme('dark')} title="Dark theme" aria-label="Dark theme"><Moon size={14} /></button>
        </div>
      )}
      <div className="sidebar-footer">
        <div className="mini-avatar">{displayName(user)[0].toUpperCase()}</div>
        <Link className="profile-link" to={`/${role}/profile`} onClick={() => setMobileOpen(false)}>
          <strong>{displayName(user)}</strong>
          <span>{role} · Profile</span>
        </Link>
        <button type="button" onClick={onLogout} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
      </div>
    </div>
  </aside>
}

export function DashboardTopbar({ role, user, onMenu, onLogout, label }) {
  const noticesPath = role === 'admin' ? '/admin/notices' : role === 'teacher' ? '/teacher/notices' : '/student/notices'
  return <header className="dashboard-topbar">
    <button type="button" className="mobile-menu" onClick={onMenu} aria-label="Open navigation"><Icon name="menu" /></button>
    <div className="breadcrumbs"><Link to={`/${role}/dashboard`}>Home</Link><b>›</b><strong>{label}</strong></div>
    <div className="top-actions">
      <Link className="top-icon-link" to={noticesPath} aria-label="Notices" title="Notices"><Icon name="bell" size={17} /></Link>
      <Link className="top-user-link" to={`/${role}/profile`}>
        <span className="top-user-avatar">{displayName(user)[0].toUpperCase()}</span>
        <span>{displayName(user)}</span>
      </Link>
      <Button variant="outline" onClick={onLogout}>Sign out</Button>
    </div>
  </header>
}
