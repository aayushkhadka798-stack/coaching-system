import { Link } from 'react-router-dom'
import { BRAND_NAME } from '../../utils/constants'

export default function AuthLayout({ children, role = 'portal' }) {
  const mascotByRole = {
    admin: { src: '/mascot-success.png', alt: 'Administrator mascot celebrating a center achievement', title: 'Your center, organized and growing.', message: 'Manage your teachers, students, and center operations in one place.' },
    student: { src: '/mascot-coding.png', alt: 'Student mascot learning with a laptop', title: 'Your learning journey starts here.', message: 'Stay connected to your classes, progress, and coaching center.' },
    portal: { src: '/mascot-teacher.png', alt: 'Teacher mascot helping students learn', title: 'Teach with confidence.', message: 'One simple place for teachers and students to stay connected.' },
  }
  const mascot = mascotByRole[role] || mascotByRole.portal

  return <main className="auth-page"><section className={`auth-mascot-panel auth-mascot-panel-${role}`}><Link className="auth-brand" to="/"><img src="/tuition-hub-logo.png" alt="Tuition Hub" /></Link><div className="auth-mascot-copy"><span>{role === 'admin' ? 'CENTER ADMIN' : role === 'student' ? 'STUDENT ACCESS' : 'LEARN WITH CONFIDENCE'}</span><h2>{mascot.title}</h2><p>{mascot.message}</p></div><img className="auth-mascot" src={mascot.src} alt={mascot.alt} /></section><section className="auth-form-panel">{children}<small className="auth-project-note">{BRAND_NAME} · Coaching center management</small></section></main>
}
