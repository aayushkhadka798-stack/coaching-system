import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Bell, BookOpenCheck, CalendarDays, ClipboardCheck, GraduationCap, Layers3, UsersRound, Wallet } from 'lucide-react'

const roles = [
  {
    id: 'admin',
    title: 'Admin',
    summary: 'Manage the center day to day.',
    details: ['Students, teachers and center codes', 'Courses, batches, schedules and enrollments', 'Fee billing, eSewa/cash tracking and notices'],
    Icon: UsersRound,
    previewTitle: 'Admin dashboard',
    ctaLabel: 'Open admin login',
    ctaTo: '/admin/login',
    metrics: [['Students', '128'], ['Batches', '6'], ['Fees due', '14']],
    preview: [['Students & Enrollments', 'Manage profiles and batch seats'], ['Courses & Batches', 'Assign teachers and weekly rooms'], ['Fees & Payments', 'Track eSewa, cash and bank ledger']],
  },
  {
    id: 'teacher',
    title: 'Teacher',
    summary: 'Stay on top of assigned learning.',
    details: ['Assigned batches and student rosters', 'Fast daily attendance marking', 'Exam creation and marks entry'],
    Icon: ClipboardCheck,
    previewTitle: 'Teacher dashboard',
    ctaLabel: 'Teacher sign in',
    ctaTo: '/login',
    metrics: [['My students', '42'], ['Batches', '3'], ['Attendance', '94%']],
    preview: [['My batches', 'View rosters and weekly schedule'], ['Mark attendance', 'Present, late or absent in one click'], ['Exams & grading', 'Record marks with auto-grades']],
  },
  {
    id: 'student',
    title: 'Student',
    summary: 'Keep learning details close at hand.',
    details: ['Enrolled batches and interactive timetable', 'Live attendance summaries and history', 'eSewa fee payment, report cards and notices'],
    Icon: GraduationCap,
    previewTitle: 'Student dashboard',
    ctaLabel: 'Student sign up',
    ctaTo: '/register',
    metrics: [['Attendance', '95%'], ['Batches', '2'], ['Avg score', '88%']],
    preview: [['Weekly timetable', 'Upcoming classes and room details'], ['Fees & eSewa', 'View balances and pay online'], ['Results & Notices', 'Download report cards and updates']],
  },
]
const previewIcons = [Layers3, CalendarDays, Bell, BookOpenCheck, Wallet]

export default function RolesSection() {
  const [active, setActive] = useState(0)
  const tabRefs = useRef([])
  const selected = roles[active]
  const selectTab = (index, focus = false) => {
    setActive(index)
    if (focus) tabRefs.current[index]?.focus()
  }
  const onKeyDown = (event) => {
    const keyDirection = { ArrowRight: 1, ArrowLeft: -1, Home: -active, End: roles.length - 1 - active }[event.key]
    if (keyDirection === undefined) return
    event.preventDefault()
    selectTab((active + keyDirection + roles.length) % roles.length, true)
  }

  return <section className="landing-section roles-section" id="roles"><div className="landing-container">
    <div className="section-intro centered"><span className="section-label">One center, three roles</span><h2>Everyone has a place here</h2><p>Choose a role to preview the workspace tools built for your day.</p></div>
    <div className="role-tabs" role="tablist" aria-label="Tuition Hub roles" onKeyDown={onKeyDown}>
      {roles.map(({ id, title, Icon }, index) => <button ref={(element) => { tabRefs.current[index] = element }} className={`role-tab${active === index ? ' is-selected' : ''}`} id={`role-tab-${id}`} key={id} type="button" role="tab" aria-selected={active === index} aria-controls={`role-panel-${id}`} tabIndex={active === index ? 0 : -1} onClick={() => selectTab(index)}><Icon size={19} />{title}</button>)}
    </div>
    <div className="role-panel" id={`role-panel-${selected.id}`} role="tabpanel" aria-labelledby={`role-tab-${selected.id}`} tabIndex="0">
      <div className="role-panel-copy"><span className="role-tag">Tuition Hub · {selected.title}</span><h3>{selected.summary}</h3><ul>{selected.details.map((detail) => <li key={detail}><span aria-hidden="true">✓</span>{detail}</li>)}</ul></div>
      <div className="role-preview" aria-label={`${selected.title} dashboard preview`}><div className="role-preview-top"><span><selected.Icon size={16} /> {selected.previewTitle}</span><span className="sample-pill">Sample preview</span></div><div className="admin-preview-metrics">{selected.metrics.map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><div className="role-preview-subheading">{selected.id === 'admin' ? 'Admin shortcuts' : 'Workspace modules'}</div><div className="role-preview-list">{selected.preview.map(([title, detail], index) => { const Icon = previewIcons[index % previewIcons.length]; return <div className="role-preview-item" key={title}><span className="role-preview-icon"><Icon size={16} /></span><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={16} /></div> })}</div><Link className="role-admin-link" to={selected.ctaTo}>{selected.ctaLabel} <ArrowUpRight size={16} /></Link></div>
    </div>
  </div></section>
}
