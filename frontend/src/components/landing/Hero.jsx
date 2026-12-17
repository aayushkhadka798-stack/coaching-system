import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, Clock3, ShieldCheck, UsersRound, Wallet } from 'lucide-react'

const highlights = [
  ['Center-isolated workspaces', ShieldCheck],
  ['eSewa & cash fee tracking', Wallet],
  ['Live schedules & attendance', CalendarDays],
]

export default function Hero() {
  return <section className="landing-hero"><div className="landing-container hero-grid">
    <div className="hero-copy"><span className="hero-kicker">For coaching and tuition centers</span><h1>Run your coaching center with <span>clarity.</span></h1>
      <p>Students, batches, attendance, fees, exams and notices in one calm workspace. No more paper registers or scattered spreadsheets.</p>
      <div className="hero-actions"><Link className="landing-button landing-button-primary landing-button-large" to="/admin/login">Admin workspace <ArrowRight size={17} /></Link><Link className="landing-button landing-button-ghost landing-button-large" to="/register">Join as a student</Link></div>
      <p className="hero-signin-hint">Teacher or returning student? <Link to="/login">Sign in to your portal →</Link></p>
      <ul className="hero-highlights" aria-label="Platform highlights">{highlights.map(([label, Icon]) => <li key={label}><Icon size={15} /><span>{label}</span></li>)}</ul>
    </div>
    <div className="hero-visual" aria-label="Tuition Hub preview">
      <div className="mascot-orbit" aria-hidden="true" /><img className="hero-mascot" src="/mascot-bookworm.png" alt="Tuition Hub's smiling student mascot waving with a book" />
      <section className="preview-card" aria-label="Sample dashboard data"><div className="preview-top"><strong>Today at your center</strong><span className="sample-pill">Live preview</span></div>
        <div className="preview-stats"><article><span className="preview-icon green"><Check size={16} /></span><small>Attendance</small><strong>94%</strong></article><article><span className="preview-icon amber"><UsersRound size={16} /></span><small>Batches today</small><strong>6</strong></article><article><span className="preview-icon peach"><CalendarDays size={16} /></span><small>Fees due</small><strong>12</strong></article></div>
        <div className="preview-classes"><div className="preview-class-heading"><strong>Upcoming classes</strong><span>Today</span></div><div className="class-row"><span className="class-time">09:00</span><div><strong>Mathematics · Grade 10</strong><small>Room 2 · Sita Sharma</small></div><Clock3 size={15} /></div><div className="class-row"><span className="class-time">11:30</span><div><strong>Science · Grade 9</strong><small>Room 1 · Ramesh Karki</small></div><Clock3 size={15} /></div></div>
      </section>
    </div>
  </div></section>
}
