import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export default function CtaSection() {
  return <section className="cta-section"><div className="landing-container cta-inner"><div><span className="section-label">Your next chapter</span><h2>Make every lesson count.</h2></div><div className="cta-actions"><Link className="landing-button landing-button-light landing-button-large" to="/admin/login">Set up your center <ArrowRight size={17} /></Link><Link className="landing-button landing-button-outline-light landing-button-large" to="/register">I am a student</Link></div></div></section>
}
