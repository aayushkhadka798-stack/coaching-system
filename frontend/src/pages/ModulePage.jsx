import { Link } from 'react-router-dom'
import { Card } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useState } from 'react'
import ConfirmDialog from '../components/shared/ConfirmDialog'
import AdminPageShell from '../components/dashboard/AdminPageShell'
import PageHeader from '../components/shared/PageHeader'
import { DashboardSidebar, DashboardTopbar, roleNavigation } from '../components/dashboard/DashboardNavigation'

export default function ModulePage({ role, title, description }) {
  if (role === 'admin') return <AdminModulePage title={title} description={description} />
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const activePath = title.toLowerCase().replace('my ', '')
  return <div className="dashboard-shell"><DashboardSidebar role={role} user={user} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} activePath={activePath} onLogout={() => setConfirmLogout(true)} /><main className="dashboard-main"><DashboardTopbar role={role} user={user} label={`${roleNavigation[role].label} · ${title}`} onMenu={() => setMobileOpen(true)} onLogout={() => setConfirmLogout(true)} /><div className="dashboard-content"><PageHeader title={title} description={description} /><Card><h2>Coming soon</h2><p>This protected route is connected and ready for the {title.toLowerCase()} module.</p><Link to={`/${role}/dashboard`}>Back to dashboard</Link></Card></div></main><ConfirmDialog open={confirmLogout} title="Sign out?" description="Are you sure you want to sign out?" confirmLabel="Sign out" variant="info" onCancel={() => setConfirmLogout(false)} onConfirm={logout} /></div>
}

function AdminModulePage({ title, description }) {
  return <AdminPageShell activePath={title.toLowerCase()} title={title}><PageHeader title={title} description={description} /><Card className="module-placeholder"><div className="module-placeholder-icon">✦</div><h2>{title} workspace</h2><p>This section is connected and ready for center-managed records.</p><Link className="ui-button ui-button-outline" to="/admin/dashboard">Back to dashboard</Link></Card></AdminPageShell>
}
