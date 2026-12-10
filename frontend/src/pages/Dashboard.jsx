import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboard } from '../api/authApi'
import { useAuth } from '../context/AuthContext'
import { Badge, Button, Card, Icon } from '../components/ui'
import ConfirmDialog from '../components/shared/ConfirmDialog'
import { DashboardSidebar, DashboardTopbar } from '../components/dashboard/DashboardNavigation'

const roleConfig = {
  admin: { label: 'Admin workspace', links: [['Dashboard', 'dashboard', 'home'], ['Teachers', 'teachers', 'users'], ['Students', 'students', 'users'], ['Courses', 'courses', 'book'], ['Fees', 'fees', 'wallet']], metrics: [['Total students', 'students', 'users', 'orange'], ['Active teachers', 'teachers', 'book', 'green'], ['Active batches', 'active_batches', 'calendar', 'gold']] },
  teacher: { label: 'Teacher workspace', links: [['Dashboard', 'dashboard', 'home'], ['My batches', 'batches', 'calendar'], ['Attendance', 'attendance', 'users'], ['Exams', 'exams', 'book']], metrics: [['My students', 'students', 'users', 'blue'], ['Active batches', 'active_batches', 'calendar', 'green'], ['Classes this week', 'classes', 'book', 'orange'], ['Average attendance', 'attendance_rate', 'chart', 'purple']] },
  student: { label: 'Student workspace', links: [['Dashboard', 'dashboard', 'home'], ['Attendance', 'attendance', 'calendar'], ['Fees', 'fees', 'wallet'], ['Results', 'results', 'chart']], metrics: [['Attendance', 'attendance_rate', 'calendar', 'blue'], ['Current batches', 'active_batches', 'book', 'green'], ['Outstanding fees', 'outstanding_fees', 'wallet', 'orange'], ['Latest result', 'latest_result', 'chart', 'purple']] },
}

function formatMetric(value, key) {
  if (value === null || value === undefined) return 'No data'
  if (key === 'attendance_rate' || key === 'latest_result') return `${value}%`
  if (key === 'monthly_revenue' || key === 'outstanding_fees') return `NPR ${Number(value).toLocaleString('en-IN')}`
  return Number(value).toLocaleString('en-IN')
}

function MetricCard({ metric, data, role }) {
  const [title, key, icon, tone] = metric
  const destinations = { students: 'students', teachers: 'teachers', active_batches: 'batches' }
  return <Card className="metric-card"><div className={`metric-icon ${tone}`}><Icon name={icon} /></div><div className="metric-copy"><p>{title}</p><strong>{formatMetric(data?.metrics?.[key], key)}</strong><span className="metric-change">{data ? 'Live data' : 'Loading'}</span></div>{role === 'admin' && destinations[key] && <Link className="metric-card-link" to={`/admin/${destinations[key]}`} aria-label={`View ${title}`}><Icon name="arrow" size={15} /></Link>}</Card>
}

function RevenueChart() {
  return <Card className="chart-card"><div className="section-heading"><div><h2>Performance overview</h2><p>Charts will appear when historical activity is available.</p></div></div><div className="empty-summary"><Icon name="chart" /><p>No historical activity data is available yet.</p></div></Card>
}

function ActivityCard({ data }) {
  const rows = data?.activity || []
  return <Card className="activity-card"><div className="section-heading"><div><h2>Recent activity</h2><p>Latest updates from your workspace</p></div></div>{rows.length ? <div className="activity-list">{rows.map((row) => <div className="activity-row" key={`${row.title}-${row.created_at}`}><div className="activity-avatar"><Icon name="users" size={17} /></div><div><strong>{row.title}</strong><p>{row.detail}</p></div><time>{new Date(row.created_at).toLocaleDateString()}</time></div>)}</div> : <p className="muted">No recent activity yet.</p>}</Card>
}

function AdminQuickAccess() {
  return <Link className="admin-add-student" to="/admin/students">Add a student <Icon name="arrow" size={19} /></Link>
}

function AdminWorkspace({ data }) {
  const links = [['Students', 'Manage student records and enrollments', 'students', 'users', 'orange'], ['Teachers', 'Keep your teaching team up to date', 'teachers', 'book', 'green'], ['Batches & courses', 'Organize classes and learning groups', 'batches', 'calendar', 'gold'], ['Payments', 'Review fees and payment history', 'payments', 'wallet', 'coral']]
  return <section className="admin-workspace-section">
    <div className="admin-section-title"><div><span className="admin-eyebrow">YOUR CENTER</span><h2>Workspace</h2></div><p>Everything you need to keep your center moving.</p></div>
    <div className="admin-workspace-grid">
      <div className="admin-shortcuts">{links.map(([title, detail, path, icon, tone]) => <Link key={path} className="admin-shortcut" to={`/admin/${path}`}><span className={`admin-shortcut-icon ${tone}`}><Icon name={icon} size={19} /></span><span><strong>{title}</strong><small>{detail}</small></span><Icon name="arrow" size={16} /></Link>)}</div>
      <Card className="admin-activity-card"><div className="admin-section-title"><div><span className="admin-eyebrow">LATEST UPDATES</span><h2>Recent activity</h2></div></div><ActivityCard data={data} /></Card>
    </div>
  </section>
}

export default function Dashboard({ role }) {
  const { user, logout } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const config = roleConfig[role]
  useEffect(() => { dashboard(role).then(({ data: result }) => setData(result)).catch(() => setError('Could not load live dashboard data.')) }, [role])
  const name = user?.first_name || user?.email?.split('@')[0] || (role === 'admin' ? 'Admin' : 'there')
  return <div className={`dashboard-shell ${role === 'admin' ? 'admin-dashboard' : ''}`}>
    <DashboardSidebar role={role} user={user} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} activePath="dashboard" onLogout={() => setConfirmLogout(true)} />
    <main className="dashboard-main"><DashboardTopbar role={role} user={user} label={config.label} onMenu={() => setMobileOpen(true)} onLogout={() => setConfirmLogout(true)} />
      <div className="dashboard-content">
        {role === 'admin' ? <div className="admin-welcome"><span className="admin-eyebrow">CENTER OVERVIEW</span><h1>Good to see you, {name}</h1><p>{data?.center || 'Your coaching center'} <span>·</span> <i className="admin-live-dot" /> Active</p></div> : <div className="welcome-row"><div><Badge>{role.toUpperCase()} PORTAL</Badge><h1>Welcome back, {name}</h1><p>Here is what is happening in your {role} workspace today.</p></div><Button variant="outline"><Icon name="calendar" size={16} /> Pick a date</Button></div>}
        {error && <p className="error">{error}</p>}
        <div className="metric-grid">{config.metrics.map((metric) => <MetricCard key={metric[0]} metric={metric} data={data} role={role} />)}</div>
        {role === 'admin' && <AdminQuickAccess />}
        {role === 'admin' && <AdminWorkspace data={data} />}
        {role !== 'admin' && <><div className="dashboard-grid"><RevenueChart /><Card className="summary-card"><div className="section-heading"><div><h2>Workspace summary</h2><p>Based on available records</p></div></div>{data?.data_availability?.attendance ? <div className="donut-wrap"><div className="donut"><strong>{data.metrics.attendance_rate}%</strong><span>attendance</span></div></div> : <div className="empty-summary"><Icon name="chart" /><p>Attendance data will appear here after attendance records are added.</p></div>}</Card></div><div className="bottom-grid"><ActivityCard data={data} /><Card className="connection-card"><div className="section-heading"><div><h2>Live connection</h2><p>Backend status</p></div><span className="status-dot">● Online</span></div><div className="connection-message"><div className="connection-icon"><Icon name="chart" /></div><strong>{data?.message || 'Dashboard connected'}</strong><p>Center: {data?.center || 'Loading...'}</p></div></Card></div></>}
      </div>
    </main>
    <ConfirmDialog open={confirmLogout} title="Sign out?" description="Are you sure you want to sign out?" confirmLabel="Sign out" variant="info" onCancel={() => setConfirmLogout(false)} onConfirm={logout} />
  </div>
}
