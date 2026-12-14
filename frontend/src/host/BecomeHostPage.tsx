import { useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, CalendarDays, Check, HousePlus, MailCheck, MapPin, PencilLine, UsersRound } from 'lucide-react'
import { Footer, Header } from '../components/SiteShell'
import { getDemoUser } from '../services'
import { properties } from '../data'
import './host.css'

const benefits = [
  { icon: UsersRound, title: 'Reach More Tenants', text: 'Connect with students and working professionals searching for accommodation.' },
  { icon: Building2, title: 'Manage Your Property', text: 'Manage property information, rooms, pricing, and availability from one dashboard.' },
  { icon: MailCheck, title: 'Receive Enquiries', text: 'View interested tenants and their enquiry details.' },
  { icon: PencilLine, title: 'Control Your Listing', text: 'Update descriptions, photos, amenities, rent, and property information.' },
  { icon: CalendarDays, title: 'Manage Availability', text: 'Update room availability when rooms become occupied or vacant.' },
  { icon: MapPin, title: 'Better Property Visibility', text: 'Present your property with photos, amenities, location, and pricing information.' },
]

const steps = [
  ['01', 'Create Your Host Account', 'Set up your host profile to get started.'],
  ['02', 'Add Your PG Details', 'Share the property, location, room, and facility information.'],
  ['03', 'Publish Your Listing', 'Review your listing and submit it for review.'],
  ['04', 'Manage Enquiries and Availability', 'Keep room availability current and follow up with interested tenants.'],
]

const faqs = [
  ['Who can become a host?', 'PG owners and authorized property managers can create a host profile and submit accommodation listings.'],
  ['What information is required to list a PG?', 'You can provide property details, location, room types, rent, deposit, facilities, and photos.'],
  ['Can I manage multiple PG properties?', 'Yes. Your host dashboard keeps the properties associated with your host account together.'],
  ['Can I update my rent and availability?', 'Yes. Update room prices, bed counts, and availability from Rooms & Availability.'],
  ['How do tenants contact me?', 'Visit requests and other enquiries for your properties appear in the Enquiries section.'],
  ['Can I edit or remove my listing?', 'Yes. You can edit listing details or unpublish and remove your own listing from My Properties.'],
]

function hostStartPath() {
  const user = getDemoUser()
  if (user?.role === 'Host' || user?.role === 'PG Owner') return '/host/dashboard'
  if (user?.role === 'Tenant') return '/host/onboarding?upgrade=1'
  return '/host/onboarding'
}

function StartHostButton({ className = 'host-btn host-btn-primary', children = 'List Your PG' }: {className?:string;children?:React.ReactNode}) {
  const navigate = useNavigate()
  return <button type="button" className={className} onClick={() => navigate(hostStartPath())}>{children}</button>
}

export default function BecomeHostPage() {
  return <><Header/><main className="host-landing">
    <section className="host-hero"><div className="host-hero-copy"><p className="host-eyebrow"><HousePlus size={15}/> FOR PG OWNERS</p><h1>Your Property.<br/><span>More Possibilities.</span></h1><p>Turn your available rooms into opportunities. List your PG on NearNest and connect with students and professionals looking for their next home.</p><div className="host-hero-actions"><StartHostButton/><a className="host-btn host-btn-secondary" href="#host-how-it-works">How It Works</a></div><div className="host-hero-note"><Check size={15}/>Manage your listings and enquiries in one place</div></div><div className="host-hero-visual"><img src={properties[0].image} alt="Comfortable shared accommodation in Bangalore"/><div className="host-image-caption"><span><Building2 size={16}/> Your property, presented clearly</span><span className="host-image-dot"/></div><div className="host-photo-accent"><img src={properties[2].image} alt="Bright accommodation interior"/></div></div></section>

    <section className="host-section host-benefits" id="host-benefits"><div className="host-section-heading"><p className="host-eyebrow">A BETTER WAY TO MANAGE</p><h2>Why host with NearNest?</h2><p>Tools to help you present and manage your property.</p></div><div className="host-benefit-grid">{benefits.map(({icon:Icon,title,text})=><article className="host-benefit-card" key={title}><span className="host-benefit-icon"><Icon size={21} strokeWidth={1.8}/></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>

    <section className="host-section host-process" id="host-how-it-works"><div className="host-section-heading"><p className="host-eyebrow">SIMPLE STEPS</p><h2>How it works</h2><p>From property details to managing tenant enquiries.</p></div><div className="host-step-grid">{steps.map(([number,title,text])=><article className="host-step" key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div><div className="host-process-action"><StartHostButton>Become a Host <ArrowRight size={17}/></StartHostButton></div></section>

    <section className="host-section host-faq"><div className="host-section-heading"><p className="host-eyebrow">COMMON QUESTIONS</p><h2>Host FAQ</h2></div><div className="host-faq-list">{faqs.map(([question,answer])=><details key={question}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}</div></section>

    <section className="host-final-cta"><div><p className="host-eyebrow">READY WHEN YOU ARE</p><h2>Ready to list your property?</h2><p>Bring your PG online and make it easier for people to discover your accommodation.</p></div><StartHostButton>Start Listing Your PG <ArrowRight size={17}/></StartHostButton></section>
  </main><Footer/></>
}
