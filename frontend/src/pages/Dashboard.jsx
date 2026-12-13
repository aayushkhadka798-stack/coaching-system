import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboard } from '../api/authApi'
import { useAuth } from '../context/AuthContext'
import { Badge, Button, Card, Icon } from '../components/ui'
import ConfirmDialog from '../components/shared/ConfirmDialog'
import { DashboardSidebar, DashboardTopbar } from '../components/dashboard/DashboardNavigation'
import { listFees, listPayments } from '../api/feesApi'

const roleConfig = {
  admin: { label: 'Admin workspace', links: [['Dashboard', 'dashboard', 'home'], ['Teachers', 'teachers', 'users'], ['Students', 'students', 'users'], ['Courses', 'courses', 'book'], ['Fees', 'fees', 'wallet']], metrics: [['Total students', 'students', 'users', 'orange'], ['Active teachers', 'teachers', 'book', 'green'], ['Active batches', 'active_batches', 'calendar', 'gold'], ['Pending fees', 'pending_fees', 'wallet', 'orange']] },
  teacher: { label: 'Teacher workspace', links: [['Dashboard', 'dashboard', 'home'], ['My batches', 'batches', 'calendar'], ['Attendance', 'attendance', 'users'], ['Exams', 'exams', 'book']], metrics: [['My students', 'students', 'users', 'blue'], ['Active batches', 'active_batches', 'calendar', 'green'], ['Classes this week', 'classes', 'book', 'orange'], ['Average attendance', 'attendance_rate', 'chart', 'purple']] },
  student: { label: 'Student workspace', links: [['Dashboard', 'dashboard', 'home'], ['Attendance', 'attendance', 'calendar'], ['Fees', 'fees', 'wallet'], ['Results', 'results', 'chart']], metrics: [['Attendance', 'attendance_rate', 'calendar', 'blue'], ['Current batches', 'active_batches', 'book', 'green'], ['Outstanding fees', 'outstanding_fees', 'wallet', 'orange'], ['Latest result', 'latest_result', 'chart', 'purple']] },
}

function formatMetric(value, key) {
  if (value === null || value === undefined) return 'No data'
  if (key === 'attendance_rate' || key === 'latest_result') return `${value}%`
  if (key === 'monthly_revenue' || key === 'outstanding_fees') return `NPR ${Number(value).toLocaleString('en-IN')}`
  return Number(value).toLocaleString('en-IN')
}

function MetricCard({ metric, data, role, value }) {
  const [title, key, icon, tone] = metric
  const destinations = { students: 'students', teachers: 'teachers', active_batches: 'batches', pending_fees: 'fees' }
  const shown = value ?? formatMetric(data?.metrics?.[key], key)
  const content = <><div className={`metric-icon ${tone}`}><Icon name={icon} /></div><div className="metric-copy"><p>{title}</p><strong>{shown}</strong></div><span className="metric-card-link" aria-hidden="true"><Icon name="arrow" size={15} /></span></>
  return role === 'admin' ? <Link className="metric-card" to={`/admin/${destinations[key]}`} aria-label={`${title}: ${shown}. View ${title.toLowerCase()}`}>{content}</Link> : <Card className="metric-card">{content}</Card>
}

function RevenueChart() {
  return <Card className="chart-card"><div className="section-heading"><div><h2>Performance overview</h2><p>Charts will appear when historical activity is available.</p></div></div><div className="empty-summary"><Icon name="chart" /><p>No historical activity data is available yet.</p></div></Card>
}

function ActivityCard({ data }) {
  const rows = data?.activity || []
  return <Card className="activity-card"><div className="section-heading"><div><h2>Recent activity</h2><p>Latest updates from your workspace</p></div></div>{rows.length ? <div className="activity-list">{rows.map((row) => <div className="activity-row" key={`${row.title}-${row.created_at}`}><div className="activity-avatar"><Icon name="users" size={17} /></div><div><strong>{row.title}</strong><p>{row.detail}</p></div><time>{new Date(row.created_at).toLocaleDateString()}</time></div>)}</div> : <p className="muted">No recent activity is available yet. The dashboard API returned no activity records.</p>}</Card>
}

function AdminQuickAccess() {
  return <Link className="admin-add-student" to="/admin/students">Add a student <Icon name="arrow" size={19} /></Link>
}

function FeesOverview({ fees, payments, loading, error }) {
  if (loading || error) return <Card className="fees-overview"><h2>Fees this month</h2><p className="dashboard-empty">{loading ? 'Loading fee records…' : 'Fee records could not be loaded. Check the fees service and try again.'}</p></Card>
  const now = new Date()
  const monthPayments = payments.filter((payment) => { const date = new Date(payment.created_at); return payment.status === 'confirmed' && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear() })
  const collected = monthPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const billedFees = fees.filter((fee) => { const date = new Date(`${fee.due_date}T00:00:00`); return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear() })
  const billed = billedFees.reduce((sum, fee) => sum + Number(fee.amount_due || 0), 0)
  const progress = billed > 0 ? Math.min(100, collected / billed * 100) : 0
  const overdue = fees.filter((fee) => Number(fee.balance) > 0 && new Date(`${fee.due_date}T00:00:00`) < new Date(now.getFullYear(), now.getMonth(), now.getDate())).slice(0, 4)
  const money = (value) => `NPR ${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return <Card className="fees-overview"><div className="section-heading"><div><h2>Fees this month</h2><p>Collected versus billed</p></div><Link to="/admin/fees">View fees <Icon name="arrow" size={14} /></Link></div><div className="fee-totals"><div><span>Collected</span><strong>{money(collected)}</strong></div><div><span>Billed this month</span><strong>{money(billed)}</strong></div></div><div className="fee-progress" role="progressbar" aria-label="Collected fees compared with billed fees" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress)}><span style={{ width: `${progress}%` }} /></div>{!fees.length ? <p className="dashboard-empty">No fee records yet. Add fee records to see monthly totals and overdue balances.</p> : <><h3>Overdue fees</h3>{overdue.length ? <ul className="overdue-list">{overdue.map((fee) => <li key={fee.id}><span>{fee.student?.email || `Fee #${fee.id}`}</span><strong>{money(Number(fee.balance))}</strong></li>)}</ul> : <p className="dashboard-empty">No overdue fees. All recorded fees are up to date.</p>}</>}</Card>
}

export default function Dashboard({ role }) {
  const { user, logout } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [feeData, setFeeData] = useState(null)
  const [feeError, setFeeError] = useState(false)
  const [theme, setTheme] = useState('light')
  const config = roleConfig[role]
  useEffect(() => { dashboard(role).then(({ data: result }) => setData(result)).catch(() => setError('Could not load live dashboard data.')) }, [role])
  useEffect(() => { if (role !== 'admin') return; Promise.all([listFees(), listPayments()]).then(([fees, payments]) => setFeeData({ fees: fees.data, payments: payments.data })).catch(() => setFeeError(true)) }, [role])
  useEffect(() => { const stored = window.localStorage.getItem('tuition-hub-theme') || 'system'; const media = window.matchMedia('(prefers-color-scheme: dark)'); const update = () => setTheme(stored === 'system' ? (media.matches ? 'dark' : 'light') : stored); update(); if (stored === 'system') media.addEventListener('change', update); return () => media.removeEventListener('change', update) }, [])
  const name = user?.first_name || user?.email?.split('@')[0] || (role === 'admin' ? 'Admin' : 'there')
  const pendingFees = feeData?.fees.filter((fee) => Number(fee.balance) > 0).length
  const metricValue = (metric) => metric[1] === 'pending_fees' ? (feeData ? pendingFees : '—') : undefined
  return <div data-theme={theme} className={`dashboard-shell ${role === 'admin' ? 'admin-dashboard' : ''}`}>
    <DashboardSidebar role={role} user={user} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} activePath="dashboard" onLogout={() => setConfirmLogout(true)} />
    <main className="dashboard-main"><DashboardTopbar role={role} user={user} label={config.label} onMenu={() => setMobileOpen(true)} onLogout={() => setConfirmLogout(true)} />
      <div className="dashboard-content">
        {role === 'admin' ? <div className="admin-welcome"><div><span className="admin-eyebrow">CENTER OVERVIEW</span><h1>Good to see you, {name}.</h1><p>{data?.center || 'Your coaching center'}</p></div><AdminQuickAccess /></div> : <div className="welcome-row"><div><Badge>{role.toUpperCase()} PORTAL</Badge><h1>Welcome back, {name}</h1><p>Here is what is happening in your {role} workspace today.</p></div><Button variant="outline"><Icon name="calendar" size={16} /> Pick a date</Button></div>}
        {error && <p className="error">{error}</p>}
        <div className="metric-grid">{config.metrics.map((metric) => <MetricCard key={metric[0]} metric={metric} data={data} role={role} value={metricValue(metric)} />)}</div>
        {role === 'admin' && <div className="admin-overview-grid"><FeesOverview fees={feeData?.fees || []} payments={feeData?.payments || []} loading={!feeData && !feeError} error={feeError} /><div className="admin-activity-card"><ActivityCard data={data} /></div></div>}
        {role !== 'admin' && <><div className="dashboard-grid"><RevenueChart /><Card className="summary-card"><div className="section-heading"><div><h2>Workspace summary</h2><p>Based on available records</p></div></div>{data?.data_availability?.attendance ? <div className="donut-wrap"><div className="donut"><strong>{data.metrics.attendance_rate}%</strong><span>attendance</span></div></div> : <div className="empty-summary"><Icon name="chart" /><p>Attendance data will appear here after attendance records are added.</p></div>}</Card></div><div className="bottom-grid"><ActivityCard data={data} /><Card className="connection-card"><div className="section-heading"><div><h2>Live connection</h2><p>Backend status</p></div><span className="status-dot">● Online</span></div><div className="connection-message"><div className="connection-icon"><Icon name="chart" /></div><strong>{data?.message || 'Dashboard connected'}</strong><p>Center: {data?.center || 'Loading...'}</p></div></Card></div></>}
      </div>
    </main>
    <ConfirmDialog open={confirmLogout} title="Sign out?" description="Are you sure you want to sign out?" confirmLabel="Sign out" variant="info" onCancel={() => setConfirmLogout(false)} onConfirm={logout} />
  </div>
}
