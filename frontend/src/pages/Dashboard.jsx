import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Copy, Check } from 'lucide-react'
import { dashboard } from '../api/authApi'
import { useAuth } from '../context/AuthContext'
import { useThemePreference } from '../hooks/useThemePreference'
import { Badge, Card, Icon } from '../components/ui'
import ConfirmDialog from '../components/shared/ConfirmDialog'
import { DashboardSidebar, DashboardTopbar } from '../components/dashboard/DashboardNavigation'
import { listFees, listPayments } from '../api/feesApi'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const roleConfig = {
  admin: {
    label: 'Admin workspace',
    metrics: [
      ['Total students', 'students', 'users', 'orange', '/admin/students'],
      ['Active teachers', 'teachers', 'book', 'green', '/admin/teachers'],
      ['Active batches', 'active_batches', 'calendar', 'gold', '/admin/batches'],
      ['Pending fees', 'pending_fees', 'wallet', 'orange', '/admin/fees'],
    ],
  },
  teacher: {
    label: 'Teacher workspace',
    metrics: [
      ['My students', 'students', 'users', 'orange', '/teacher/batches'],
      ['Active batches', 'active_batches', 'calendar', 'green', '/teacher/batches'],
      ['Weekly classes', 'classes', 'clock', 'gold', '/teacher/batches'],
      ['Avg attendance', 'attendance_rate', 'clipboard', 'orange', '/teacher/attendance'],
    ],
  },
  student: {
    label: 'Student workspace',
    metrics: [
      ['Attendance', 'attendance_rate', 'clipboard', 'green', '/student/attendance'],
      ['Active batches', 'active_batches', 'book', 'orange', '/student/batches'],
      ['Outstanding fees', 'outstanding_fees', 'wallet', 'gold', '/student/fees'],
      ['Latest result', 'latest_result', 'award', 'orange', '/student/results'],
    ],
  },
}

const adminShortcuts = [
  ['Manage teachers', 'Add instructors & reset passwords', '/admin/teachers', 'users', 'orange'],
  ['Enroll students', 'Seat students in active batches', '/admin/enrollments', 'clipboard', 'green'],
  ['Courses & fees', 'Configure course catalog & pricing', '/admin/courses', 'book', 'gold'],
  ['Batches & timetable', 'Set class slots and room assignments', '/admin/batches', 'calendar', 'coral'],
  ['Fee billing & cash', 'Create bills & log cash/bank receipts', '/admin/fees', 'wallet', 'orange'],
  ['Publish notices', 'Send announcements to center roles', '/admin/notices', 'bell', 'green'],
]

function formatMetric(value, key, data) {
  if (value === null || value === undefined) return '—'
  if (key === 'attendance_rate') return `${value}%`
  if (key === 'latest_result') {
    const grade = data?.metrics?.latest_grade
    return grade ? `${value}% (${grade})` : `${value}%`
  }
  if (key === 'monthly_revenue' || key === 'outstanding_fees') return `NPR ${Number(value).toLocaleString('en-IN')}`
  return Number(value).toLocaleString('en-IN')
}

function MetricCard({ metric, data, value }) {
  const [title, key, icon, tone, to] = metric
  const shown = value ?? formatMetric(data?.metrics?.[key], key, data)
  return (
    <Link className="metric-card" to={to} aria-label={`${title}: ${shown}`}>
      <div className={`metric-icon ${tone}`}><Icon name={icon} /></div>
      <div className="metric-copy">
        <p>{title}</p>
        <strong>{shown}</strong>
      </div>
      <span className="metric-card-link" aria-hidden="true"><Icon name="arrow" size={15} /></span>
    </Link>
  )
}

function ActivityCard({ data }) {
  const rows = data?.activity || []
  return (
    <Card className="activity-card">
      <div className="section-heading">
        <div><h2>Recent activity</h2><p>Latest updates from your center</p></div>
      </div>
      {rows.length ? (
        <div className="activity-list">
          {rows.map((row, idx) => (
            <div className="activity-row" key={`${row.title}-${idx}`}>
              <div className="activity-avatar"><Icon name="bell" size={15} /></div>
              <div><strong>{row.title}</strong><p>{row.detail}</p></div>
              <time>{new Date(row.created_at).toLocaleDateString()}</time>
            </div>
          ))}
        </div>
      ) : (
        <p className="dashboard-empty">No recent activity records yet.</p>
      )}
    </Card>
  )
}

function FeesOverview({ fees, payments, loading, error }) {
  if (loading || error) {
    return (
      <Card className="fees-overview">
        <h2>Fees this month</h2>
        <p className="dashboard-empty">{loading ? 'Loading fee records…' : 'Fee records could not be loaded right now.'}</p>
      </Card>
    )
  }
  const now = new Date()
  const monthPayments = payments.filter((payment) => {
    const date = new Date(payment.created_at)
    return payment.status === 'confirmed' && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  })
  const collected = monthPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const billedFees = fees.filter((fee) => {
    const date = new Date(`${fee.due_date}T00:00:00`)
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  })
  const billed = billedFees.reduce((sum, fee) => sum + Number(fee.amount_due || 0), 0)
  const progress = billed > 0 ? Math.min(100, (collected / billed) * 100) : collected > 0 ? 100 : 0
  const overdue = fees.filter((fee) => Number(fee.balance) > 0 && new Date(`${fee.due_date}T00:00:00`) < new Date(now.getFullYear(), now.getMonth(), now.getDate())).slice(0, 4)
  const money = (value) => `NPR ${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <Card className="fees-overview">
      <div className="section-heading">
        <div><h2>Fees this month</h2><p>Collected versus billed</p></div>
        <Link to="/admin/fees">Manage fees <Icon name="arrow" size={14} /></Link>
      </div>
      <div className="fee-totals">
        <div><span>Collected</span><strong>{money(collected)}</strong></div>
        <div><span>Billed this month</span><strong>{money(billed)}</strong></div>
      </div>
      <div className="fee-progress" role="progressbar" aria-label="Collected fees compared with billed fees" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress)}>
        <span style={{ width: `${progress}%` }} />
      </div>
      {!fees.length ? (
        <p className="dashboard-empty">No fee records yet. Create fee bills from the Fees page to track collections.</p>
      ) : (
        <>
          <h3>Overdue balances</h3>
          {overdue.length ? (
            <ul className="overdue-list">
              {overdue.map((fee) => (
                <li key={fee.id}><span>{fee.student?.name || fee.student?.email || `Fee #${fee.id}`}</span><strong>{money(Number(fee.balance))}</strong></li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty">No overdue fees. All recorded fees are up to date.</p>
          )}
        </>
      )}
    </Card>
  )
}

function ScheduleWidget({ slots, title, linkTo, linkLabel }) {
  return (
    <Card className="fees-overview">
      <div className="section-heading">
        <div><h2>{title}</h2><p>Weekly class timetable</p></div>
        {linkTo && <Link to={linkTo}>{linkLabel} <Icon name="arrow" size={14} /></Link>}
      </div>
      {slots?.length ? (
        <div className="dashboard-schedule-list">
          {slots.map((slot) => (
            <div className="timetable-slot" key={slot.id} style={{ marginTop: 0 }}>
              <strong>{days[slot.day_of_week]} · {slot.start_time} – {slot.end_time}</strong>
              <span>{slot.batch_name}{slot.course_name ? ` (${slot.course_name})` : ''}{slot.teacher_name ? ` · ${slot.teacher_name}` : ''}{slot.room ? ` · ${slot.room}` : ''}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="dashboard-empty">No weekly class slots scheduled yet.</p>
      )}
    </Card>
  )
}

function NoticesWidget({ notices, to }) {
  return (
    <Card className="fees-overview">
      <div className="section-heading">
        <div><h2>Latest notices</h2><p>Announcements for your workspace</p></div>
        <Link to={to}>View all <Icon name="arrow" size={14} /></Link>
      </div>
      {notices?.length ? (
        <div className="activity-list">
          {notices.map((notice) => (
            <Link to={to} className="activity-row notice-mini-row" key={notice.id}>
              <div className="activity-avatar"><Icon name="bell" size={15} /></div>
              <div>
                <strong>{notice.title} {!notice.is_read && <em className="unread-dot">New</em>}</strong>
                <p>{notice.batch_name ? `Batch: ${notice.batch_name}` : 'Center announcement'} · {notice.body}</p>
              </div>
              <time>{new Date(notice.created_at).toLocaleDateString()}</time>
            </Link>
          ))}
        </div>
      ) : (
        <p className="dashboard-empty">No announcements yet.</p>
      )}
    </Card>
  )
}

export default function Dashboard({ role }) {
  const { user, logout } = useAuth()
  const { preference, resolvedTheme, changeTheme } = useThemePreference()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [feeData, setFeeData] = useState(null)
  const [feeError, setFeeError] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)

  const config = roleConfig[role]

  useEffect(() => {
    setError('')
    dashboard(role)
      .then(({ data: result }) => setData(result))
      .catch(() => setError('Could not load live dashboard data.'))
  }, [role])

  useEffect(() => {
    if (role !== 'admin') return
    Promise.all([listFees(), listPayments()])
      .then(([fees, payments]) => setFeeData({ fees: fees.data, payments: payments.data }))
      .catch(() => setFeeError(true))
  }, [role])

  const name = user?.first_name || user?.email?.split('@')[0] || (role === 'admin' ? 'Admin' : 'there')
  const centerCode = data?.center_code || user?.center?.code
  const pendingFees = feeData?.fees.filter((fee) => Number(fee.balance) > 0).length
  const metricValue = (metric) => (role === 'admin' && metric[1] === 'pending_fees' ? (feeData ? pendingFees : data?.metrics?.pending_fees ?? '—') : undefined)

  const copyCenterCode = () => {
    if (!centerCode) return
    navigator.clipboard?.writeText(centerCode).then(() => {
      setCopiedCode(true)
      toast.success(`Center code "${centerCode}" copied.`)
      setTimeout(() => setCopiedCode(false), 2000)
    }).catch(() => toast.info(`Center code: ${centerCode}`))
  }

  const attendanceBreakdown = data?.metrics?.attendance_breakdown
  const attendancePct = data?.metrics?.attendance_rate

  return (
    <div data-theme={resolvedTheme} className={`dashboard-shell tuition-shell ${role}-dashboard admin-dashboard`}>
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <DashboardSidebar role={role} user={user} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} activePath="dashboard" onLogout={() => setConfirmLogout(true)} themePreference={preference} onChangeTheme={changeTheme} />
      <main className="dashboard-main">
        <DashboardTopbar role={role} user={user} label={config.label} onMenu={() => setMobileOpen(true)} onLogout={() => setConfirmLogout(true)} />
        <div className="dashboard-content">
          <div className="admin-welcome">
            <div>
              <span className="admin-eyebrow">{role.toUpperCase()} WORKSPACE</span>
              <h1>Good to see you, {name}.</h1>
              <div className="welcome-meta-row">
                <p><span className="admin-live-dot" />{data?.center || user?.center?.name || 'Your coaching center'}</p>
                {role === 'admin' && centerCode && (
                  <button type="button" className="center-code-pill" onClick={copyCenterCode} title="Copy center code for student registration">
                    <span>Center code: <strong>{centerCode}</strong></span>
                    {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
              </div>
            </div>
            {role === 'admin' && <Link className="admin-add-student" to="/admin/students">Add a student <Icon name="arrow" size={18} /></Link>}
            {role === 'teacher' && <Link className="admin-add-student" to="/teacher/attendance">Mark attendance <Icon name="arrow" size={18} /></Link>}
            {role === 'student' && (
              Number(data?.metrics?.outstanding_fees || 0) > 0
                ? <Link className="admin-add-student" to="/student/fees">Pay pending fees <Icon name="arrow" size={18} /></Link>
                : <Link className="admin-add-student" to="/student/timetable">View timetable <Icon name="arrow" size={18} /></Link>
            )}
          </div>

          {error && <p className="error">{error}</p>}

          <div className="metric-grid">
            {config.metrics.map((metric) => <MetricCard key={metric[0]} metric={metric} data={data} value={metricValue(metric)} />)}
          </div>

          {role === 'admin' && (
            <>
              <div className="admin-overview-grid">
                <FeesOverview fees={feeData?.fees || []} payments={feeData?.payments || []} loading={!feeData && !feeError} error={feeError} />
                <div className="admin-activity-card"><ActivityCard data={data} /></div>
              </div>
              <section className="admin-workspace-section">
                <div className="admin-section-title">
                  <div><span className="admin-eyebrow">QUICK WORKSPACE</span><h2>Manage your center</h2></div>
                  <p>{data?.metrics?.courses ?? 0} courses · {data?.metrics?.enrollments ?? 0} active enrollments</p>
                </div>
                <div className="admin-workspace-grid">
                  <div className="admin-shortcuts">
                    {adminShortcuts.map(([title, desc, to, icon, tone]) => (
                      <Link className="admin-shortcut" key={title} to={to}>
                        <span className={`admin-shortcut-icon ${tone}`}><Icon name={icon} size={19} /></span>
                        <span><strong>{title}</strong><small>{desc}</small></span>
                        <Icon name="arrow" size={15} />
                      </Link>
                    ))}
                  </div>
                  <ScheduleWidget slots={data?.today_schedule} title="Center timetable" linkTo="/admin/batches" linkLabel="All batches" />
                </div>
              </section>
            </>
          )}

          {role === 'teacher' && (
            <>
              <div className="admin-overview-grid" style={{ marginBottom: 20 }}>
                <ScheduleWidget slots={data?.upcoming_classes} title="Weekly teaching schedule" linkTo="/teacher/batches" linkLabel="My batches" />
                <NoticesWidget notices={data?.recent_notices} to="/teacher/notices" />
              </div>
              <section className="admin-workspace-section">
                <div className="admin-section-title">
                  <div><span className="admin-eyebrow">ASSIGNED CLASSES</span><h2>My active batches</h2></div>
                  <Link to="/teacher/exams" className="text-link">Manage exams &amp; marks →</Link>
                </div>
                <div className="admin-overview-grid">
                  <div className="teacher-batch-cards">
                    {data?.batches?.length ? data.batches.map((b) => (
                      <Card key={b.id} className="teacher-mini-batch">
                        <div className="batch-card-head">
                          <Badge>{b.course_name}</Badge>
                          <small className="muted">{b.enrolled_count}/{b.capacity} seats</small>
                        </div>
                        <h3>{b.name}</h3>
                        <div className="progress-track"><span style={{ width: `${Math.min(100, b.capacity ? (b.enrolled_count / b.capacity) * 100 : 0)}%` }} /></div>
                        <div className="mini-batch-links">
                          <Link to={`/teacher/attendance?batch=${b.id}`}>Attendance</Link>
                          <Link to="/teacher/exams">Exams</Link>
                        </div>
                      </Card>
                    )) : <Card><p className="dashboard-empty">No batches assigned to you yet.</p></Card>}
                  </div>
                  <div className="admin-activity-card"><ActivityCard data={data} /></div>
                </div>
              </section>
            </>
          )}

          {role === 'student' && (
            <>
              <div className="admin-overview-grid" style={{ marginBottom: 20 }}>
                <ScheduleWidget slots={data?.upcoming_classes} title="My weekly classes" linkTo="/student/timetable" linkLabel="Full timetable" />
                <Card className="fees-overview">
                  <div className="section-heading">
                    <div><h2>Attendance overview</h2><p>Across all enrolled batches</p></div>
                    <Link to="/student/attendance">Details <Icon name="arrow" size={14} /></Link>
                  </div>
                  {attendancePct !== null && attendancePct !== undefined ? (
                    <div className="student-att-summary">
                      <div className="donut" style={{ background: `radial-gradient(var(--admin-card) 0 54%, transparent 55%), conic-gradient(#27936a 0 ${attendancePct}%, var(--admin-border) ${attendancePct}% 100%)` }}>
                        <strong>{attendancePct}%</strong>
                        <span>present</span>
                      </div>
                      <div className="att-breakdown-list">
                        <div><span>Present</span><strong>{attendanceBreakdown?.present ?? 0}</strong></div>
                        <div><span>Late</span><strong>{attendanceBreakdown?.late ?? 0}</strong></div>
                        <div><span>Absent</span><strong>{attendanceBreakdown?.absent ?? 0}</strong></div>
                        <div><span>Total sessions</span><strong>{attendanceBreakdown?.total ?? 0}</strong></div>
                      </div>
                    </div>
                  ) : (
                    <p className="dashboard-empty">Attendance records will appear here once your teachers mark classes.</p>
                  )}
                </Card>
              </div>
              <div className="admin-overview-grid">
                <NoticesWidget notices={data?.recent_notices} to="/student/notices" />
                <div className="admin-activity-card"><ActivityCard data={data} /></div>
              </div>
            </>
          )}
        </div>
      </main>
      <ConfirmDialog open={confirmLogout} title="Sign out?" description="Are you sure you want to sign out?" confirmLabel="Sign out" variant="info" onCancel={() => setConfirmLogout(false)} onConfirm={logout} />
    </div>
  )
}
