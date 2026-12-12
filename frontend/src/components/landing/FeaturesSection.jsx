import { Bell, BookOpenCheck, ClipboardCheck, GraduationCap, Layers3, Wallet } from 'lucide-react'

const features = [
  ['Students', 'Keep student profiles and enrollments organized.', GraduationCap],
  ['Batches', 'Manage courses, batches, schedules and assignments.', Layers3],
  ['Attendance', 'Review attendance records and student summaries.', ClipboardCheck],
  ['Fees', 'Track fee records and payment activity.', Wallet],
  ['Exams', 'Give students a place to review exam results.', BookOpenCheck],
  ['Notices', 'Share center updates with students in one place.', Bell],
]

export default function FeaturesSection() {
  return <section className="landing-section features-section" id="features"><div className="landing-container">
    <div className="section-intro centered"><span className="section-label">Everything in one place</span><h2>Tools for a smoother center day</h2><p>Bring the everyday details of running a learning center together.</p></div>
    <div className="feature-grid">{features.map(([title, copy, Icon]) => <article className="feature-card" key={title}><span className="feature-icon"><Icon size={22} strokeWidth={1.8} /></span><h3>{title}</h3><p>{copy}</p></article>)}</div>
  </div></section>
}
