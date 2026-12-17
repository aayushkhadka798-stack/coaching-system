import { Link } from 'react-router-dom'

export default function Footer() {
  return <footer className="landing-footer">
    <div className="landing-container footer-grid">
      <div className="footer-brand">
        <Link className="landing-brand" to="/" aria-label="Tuition Hub home"><img src="/tuition-hub-logo.png" alt="Tuition Hub" /></Link>
        <p>A calm, role-based workspace for coaching and tuition centers to manage students, batches, attendance, fees, exams, and notices.</p>
      </div>
      <div className="footer-col">
        <h3>Platform</h3>
        <a href="#features">Features</a>
        <a href="#how-it-works">How it works</a>
        <a href="#roles">Workspaces</a>
        <a href="#faq">FAQ</a>
      </div>
      <div className="footer-col">
        <h3>Portals</h3>
        <Link to="/admin/login">Admin login</Link>
        <Link to="/login">Teacher &amp; Student login</Link>
        <Link to="/register">Student registration</Link>
        <Link to="/forgot-password">Reset password</Link>
      </div>
    </div>
    <div className="landing-container footer-bottom">
      <span>© {new Date().getFullYear()} TuitionHub. Built for coaching and tuition centers.</span>
      <span>Center-scoped · Role-protected</span>
    </div>
  </footer>
}
