import { useEffect, useRef } from 'react'
import Navbar from '../../components/landing/Navbar'
import Hero from '../../components/landing/Hero'
import RoadStrip from '../../components/landing/RoadStrip'
import FeaturesSection from '../../components/landing/FeaturesSection'
import HowItWorks from '../../components/landing/HowItWorks'
import RolesSection from '../../components/landing/RolesSection'
import FaqSection from '../../components/landing/FaqSection'
import CtaSection from '../../components/landing/CtaSection'
import Footer from '../../components/landing/Footer'
import '../../styles/landing.css'

export default function LandingPage() {
  const pageRef = useRef(null)
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const page = pageRef.current
    const targets = page?.querySelectorAll('.landing-section, .hero-copy, .hero-visual')
    if (!targets?.length) return
    page.classList.add('has-reveal')
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); observer.unobserve(entry.target) }
    }), { threshold: .12 })
    targets.forEach((target) => observer.observe(target))
    return () => { observer.disconnect(); page.classList.remove('has-reveal') }
  }, [])
  return <div className="landing-page" ref={pageRef}><Navbar /><main><Hero /><RoadStrip /><FeaturesSection /><HowItWorks /><RolesSection /><FaqSection /><CtaSection /></main><Footer /></div>
}
