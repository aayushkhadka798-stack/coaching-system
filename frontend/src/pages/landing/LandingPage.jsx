import Navbar from '../../components/landing/Navbar'
import Hero from '../../components/landing/Hero'
import RoadStrip from '../../components/landing/RoadStrip'
import FeaturesSection from '../../components/landing/FeaturesSection'
import HowItWorks from '../../components/landing/HowItWorks'
import RolesSection from '../../components/landing/RolesSection'
import FaqSection from '../../components/landing/FaqSection'
import CtaSection from '../../components/landing/CtaSection'
import '../../styles/landing.css'

export default function LandingPage() {
  return <div className="landing-page"><Navbar /><main><Hero /><RoadStrip /><FeaturesSection /><HowItWorks /><RolesSection /><FaqSection /><CtaSection /></main></div>
}
