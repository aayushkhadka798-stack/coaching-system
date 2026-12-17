import { Bell, BookOpenCheck, ClipboardCheck, GraduationCap, Layers3, Wallet } from 'lucide-react'

const features = [
  ['Students & Profiles', 'Keep student records, guardian contacts, roll numbers and enrollments neatly organized.', GraduationCap],
  ['Courses & Batches', 'Structure courses, assign teachers, set capacities and publish conflict-free schedules.', Layers3],
  ['Daily Attendance', 'Teachers mark batch attendance in seconds while students track their percentage live.', ClipboardCheck],
  ['Fees & eSewa Payments', 'Track billed amounts, overdue balances, cash/bank receipts and eSewa online payments.', Wallet],
  ['Exams & Report Cards', 'Schedule exams, record marks with automatic grading and give students printable report cards.', BookOpenCheck],
  ['Targeted Notices', 'Broadcast center-wide updates or batch-specific announcements with read tracking.', Bell],
]

export default function FeaturesSection() {
  return <section className="landing-section features-section" id="features"><div className="landing-container">
    <div className="section-intro centered"><span className="section-label">Everything in one place</span><h2>Tools for a smoother center day</h2><p>Bring the everyday details of running a coaching or tuition center together in one warm, focused system.</p></div>
    <div className="feature-grid">{features.map(([title, copy, Icon]) => <article className="feature-card" key={title}><span className="feature-icon"><Icon size={22} strokeWidth={1.8} /></span><h3>{title}</h3><p>{copy}</p></article>)}</div>
  </div></section>
}
