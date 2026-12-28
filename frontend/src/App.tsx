import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Banknote, BedDouble, Building2, Calendar, CalendarCheck, Check, ChevronDown, CircleAlert, CircleHelp, CircleUserRound, Eye, GitCompareArrows, Heart, House, ImageOff, LayoutDashboard, Mail, MapPin, MessageSquare, Plus, Search, Share2, ShieldAlert, ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { CompareBar } from './components/CompareBar'
import { CostCalculator } from './components/CostCalculator'
import { HelpChatbot } from './components/HelpChatbot'
import { InteractiveMap, type MapReferencePoint } from './components/InteractiveMap'
import { ReviewsSection } from './components/ReviewsSection'
import { Footer, Header } from './components/SiteShell'
import BecomeHostPage from './host/BecomeHostPage'
import HostOnboardingPage from './host/HostOnboardingPage'
import BookingsPage from './pages/BookingsPage'
import ComparePage from './pages/ComparePage'
import MessagesPage, { MessagesInbox } from './pages/MessagesPage'
import NotificationsPage from './pages/NotificationsPage'
import { convertToINR, CURRENCIES, EXPLORE_AMENITIES, formatMoney, getSavedIds, HOME_CATEGORIES, properties, saveIds, type CurrencyCode, type Property } from './data'
import { createBookingRequest, deleteHostProperty, DEMO_OTP_CODE, getEnquiries, getOwnerListings, getSamplePropertyBeds, getUserDisplayLabel, loginUser, loginUserWithGoogleDemo, loginUserWithPhone, registerUser, removeOwnerListing, resolvePropertyById, resolvePropertyName, saveOwnerListing, setSamplePropertyBeds, submitEnquiry, toggleCompareId, updateBookingStatus, updateEnquiry, updateHostProperty, useBookings, useChatThreads, useCompareIds, useCurrency, useDemoUser, useHostProperties, useSampleBedsRevision, type BookingStatus, type HostProperty, type HostRoom } from './services'
import { formatDistanceKm, haversineKm } from './utils/geo'
import './App.css'
import './reference.css'
import './features.css'

const KNOWN_AREAS = ['Whitefield', 'Koramangala', 'Indiranagar', 'HSR Layout', 'Electronic City']
const ROOM_OPTIONS = ['Any room', 'Single Sharing', 'Double Sharing', 'Triple Sharing', 'Private Room']

function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0 })
  }, [pathname, hash])
  return null
}

function App() {
  const [saved, setSaved] = useState<string[]>(getSavedIds)
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<number | null>(null)
  useEffect(() => () => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
  }, [])
  const toggleSaved = (id: string) => setSaved((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    saveIds(next); return next
  })
  const notify = (message: string) => {
    setToast(message)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToast('')
      toastTimerRef.current = null
    }, 2800)
  }
  return <BrowserRouter>
    <ScrollManager />
    <Routes>
      <Route path="/" element={<Home saved={saved} onSave={toggleSaved} notify={notify} />} />
      <Route path="/explore" element={<Explore saved={saved} onSave={toggleSaved} notify={notify} />} />
      <Route path="/pg/:id" element={<Details saved={saved} onSave={toggleSaved} notify={notify} />} />
      <Route path="/account/saved" element={<Wishlist saved={saved} onSave={toggleSaved} />} />
      <Route path="/account/bookings" element={<BookingsPage notify={notify} />} />
      <Route path="/account/notifications" element={<NotificationsPage />} />
      <Route path="/account/messages" element={<MessagesPage notify={notify} />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
      <Route path="/auth/:mode" element={<Auth notify={notify} />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/become-a-host" element={<BecomeHostPage />} />
      <Route path="/host/onboarding" element={<HostOnboardingPage notify={notify} />} />
      <Route path="/host/dashboard" element={<Owner notify={notify} />} />
      <Route path="/owner/*" element={<Owner notify={notify} />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    <CompareBar />
    <HelpChatbot />
    {toast && (
      <div className="toast" role="status">
        {/valid|no beds|up to 4|choose a |enter your|not connected|copy the page/i.test(toast)
          ? <CircleAlert size={17} aria-hidden="true"/>
          : <Check size={17} aria-hidden="true"/>}
        <span>{toast}</span>
      </div>
    )}
  </BrowserRouter>
}

function Symbol({name}:{name:string}){return <span className="material-symbols-outlined" aria-hidden="true">{name}</span>}

function Photo({ property, className = '' }: {property: Property; className?: string}) {
  if (!property.image) return null
  return <img className={className} src={property.image} alt={`${property.name} accommodation`} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} />
}

function SaveButton({ active, onClick }: {active: boolean; onClick: () => void}) { return <button type="button" className={`save-btn ${active ? 'active' : ''}`} aria-label={active ? 'Remove from wishlist' : 'Save to wishlist'} onClick={(event) => {event.preventDefault(); event.stopPropagation(); onClick()}}><Heart size={19} fill={active ? 'currentColor' : 'none'}/></button> }

function PropertyCard({ property, saved, onSave, compact = false, onNotify, distanceLabel }: {property: Property; saved: boolean; onSave: () => void; compact?: boolean; onNotify?: (message: string) => void; distanceLabel?: string}) {
  const currency = useCurrency()
  const compareIds = useCompareIds()
  const compared = compareIds.includes(property.id)
  const handleCompare = () => {
    const result = toggleCompareId(property.id)
    if (result.limitReached) {
      onNotify?.('You can compare up to 4 PGs at a time.')
    } else if (result.added) {
      onNotify?.(`${property.name} added to compare (${result.ids.length}/4).`)
    }
  }
  return <article className={`property-card ${compact ? 'compact' : ''}`}><Link className="card-photo" to={`/pg/${property.id}`}><Photo property={property}/></Link><SaveButton active={saved} onClick={onSave}/><div className="card-copy"><Link to={`/pg/${property.id}`} className="card-copy-link"><div className="card-title-row"><h3>{property.name}</h3><span className="availability">{property.availability}</span></div><p className="muted"><MapPin size={14}/><span>{property.locality} · {distanceLabel ?? `${property.distance} km to ${property.nearby}`}</span></p><p className="muted"><BedDouble size={14}/><span>{property.room} · {property.gender}</span></p><p className="amenity-line">{property.amenities.slice(0,3).join(' · ')}</p></Link><div className="price-compare-row"><p className="price"><strong>{formatMoney(property.rent, currency)}</strong><span>/ month</span></p><button type="button" className={`compare-toggle-btn ${compared ? 'active' : ''}`} aria-pressed={compared} onClick={handleCompare}><GitCompareArrows size={13} aria-hidden="true"/><span>{compared ? 'Added' : 'Compare'}</span></button></div></div></article>
}

function SearchForm({ initialArea = '', onSearch }: {initialArea?: string; onSearch?: (area:string, room:string) => void}) {
  const [area, setArea] = useState(initialArea)
  const [campusQuery, setCampusQuery] = useState('')
  const [room, setRoom] = useState('Any room')
  const [moveIn, setMoveIn] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!sheetOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheetOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sheetOpen])

  const executeSearch = () => {
    setSheetOpen(false)
    if (onSearch) {
      onSearch(area, room)
      return
    }
    const params = new URLSearchParams()
    const knownArea = KNOWN_AREAS.find(item => item.toLowerCase() === area.trim().toLowerCase())
    if (knownArea) params.set('locality', knownArea)
    else if (area.trim()) params.set('q', area.trim())

    if (campusQuery.trim()) {
      const existingQ = params.get('q')
      params.set('q', existingQ ? `${existingQ} ${campusQuery.trim()}` : campusQuery.trim())
    }
    if (room !== 'Any room') params.set('room', room)
    if (moveIn) params.set('moveIn', moveIn)
    navigate(`/explore${params.size ? `?${params.toString()}` : ''}`)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    executeSearch()
  }

  const clearMobileSearch = () => {
    setArea('')
    setCampusQuery('')
    setMoveIn('')
    setRoom('Any room')
  }

  const summaryParts = [
    area.trim() || campusQuery.trim() || 'Location',
    moveIn || 'Move-in date',
    room,
  ]

  return <>
    <form className="search-bar" onSubmit={submit}>
      <label className="search-field location-field">
        <MapPin size={18}/>
        <span>
          <small>Location</small>
          <input placeholder="Area, city, state, country, PIN, or college" value={area} onChange={(e) => setArea(e.target.value)} list="areas"/>
          <datalist id="areas">{KNOWN_AREAS.map((x) => <option key={x} value={x}/>)}</datalist>
        </span>
      </label>
      <label className="search-field">
        <span>
          <small>Move-in date</small>
          <input type="date" value={moveIn} onChange={(e) => setMoveIn(e.target.value)}/>
        </span>
      </label>
      <label className="search-field">
        <span>
          <small>Room type</small>
          <select value={room} onChange={(e) => setRoom(e.target.value)}>
            {ROOM_OPTIONS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </span>
        <ChevronDown size={15}/>
      </label>
      <button type="submit" className="btn btn-primary search-submit"><Symbol name="search"/> Search PGs</button>
    </form>

    <button
      type="button"
      className="mobile-search-trigger"
      onClick={() => setSheetOpen(true)}
      aria-label="Open PG search"
    >
      <span className="mobile-search-icon" aria-hidden="true">
        <Search size={19} strokeWidth={2.1}/>
      </span>
      <span className="mobile-search-copy">
        <strong>Search PGs near your college or workplace</strong>
        <small>{summaryParts.join(' • ')}</small>
      </span>
    </button>

    {sheetOpen && (
      <div className="mobile-search-backdrop" onClick={() => setSheetOpen(false)} role="presentation">
        <section
          className="mobile-search-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Search PGs"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="mobile-search-sheet-head">
            <div>
              <p className="eyebrow">SEARCH BANGALORE STAYS</p>
              <h2>Find your PG</h2>
            </div>
            <button type="button" className="mobile-sheet-close" aria-label="Close search" onClick={() => setSheetOpen(false)}>
              <X size={20}/>
            </button>
          </div>

          <form className="mobile-search-form" onSubmit={submit}>
            <div className="mobile-search-body">
              <div className="mobile-search-field">
                <label htmlFor="mobile-search-location">Location or area</label>
                <div className="mobile-input-wrap">
                  <MapPin size={17} aria-hidden="true"/>
                  <input
                    id="mobile-search-location"
                    placeholder="e.g. Koramangala, Whitefield"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                  {area && (
                    <button type="button" className="input-clear-btn" aria-label="Clear location" onClick={() => setArea('')}>
                      <X size={15}/>
                    </button>
                  )}
                </div>
                <div className="mobile-quick-chips">
                  {KNOWN_AREAS.map((item) => (
                    <button
                      type="button"
                      key={item}
                      className={area.toLowerCase() === item.toLowerCase() ? 'selected' : ''}
                      onClick={() => setArea(area.toLowerCase() === item.toLowerCase() ? '' : item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mobile-search-field">
                <label htmlFor="mobile-search-campus">College or workplace</label>
                <div className="mobile-input-wrap">
                  <Search size={17} aria-hidden="true"/>
                  <input
                    id="mobile-search-campus"
                    placeholder="Christ University, ITPL, Infosys..."
                    value={campusQuery}
                    onChange={(e) => setCampusQuery(e.target.value)}
                  />
                  {campusQuery && (
                    <button type="button" className="input-clear-btn" aria-label="Clear college or workplace" onClick={() => setCampusQuery('')}>
                      <X size={15}/>
                    </button>
                  )}
                </div>
              </div>

              <div className="mobile-search-field">
                <label htmlFor="mobile-search-movein">Move-in date</label>
                <div className="mobile-input-wrap">
                  <Calendar size={17} aria-hidden="true"/>
                  <input
                    id="mobile-search-movein"
                    type="date"
                    value={moveIn}
                    onChange={(e) => setMoveIn(e.target.value)}
                  />
                </div>
              </div>

              <div className="mobile-search-field">
                <span className="mobile-field-label">Room type</span>
                <div className="mobile-quick-chips">
                  {ROOM_OPTIONS.map((option) => (
                    <button
                      type="button"
                      key={option}
                      className={room === option ? 'selected' : ''}
                      onClick={() => setRoom(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mobile-search-footer">
              <button type="button" className="btn btn-outline" onClick={clearMobileSearch}>Clear</button>
              <button type="submit" className="btn btn-primary">
                <Search size={16}/> Search PGs
              </button>
            </div>
          </form>
        </section>
      </div>
    )}
  </>
}

function ExploreSearchForm({initialArea,initialQuery,onSearch}:{initialArea:string;initialQuery:string;onSearch:(area:string,query:string)=>void}){
  const [area,setArea]=useState(initialArea);const [query,setQuery]=useState(initialQuery)
  const areaOptions = initialArea && !KNOWN_AREAS.includes(initialArea)
    ? [...KNOWN_AREAS, initialArea]
    : KNOWN_AREAS
  return <form className="explore-search" onSubmit={event=>{event.preventDefault();onSearch(area,query)}}>
    <div className="explore-search-input-row">
      <Symbol name="search"/>
      <input aria-label="Search by college, company, or PG name" type="search" placeholder="College, company, or PG..." value={query} onChange={event=>setQuery(event.target.value)}/>
    </div>
    <span className="search-divider"/>
    <div className="explore-search-actions">
      <select aria-label="Select Bangalore area" value={area} onChange={event=>setArea(event.target.value)}>
        <option value="">All areas</option>
        {areaOptions.map(item=><option key={item}>{item}</option>)}
      </select>
      <button type="submit" className="btn btn-primary">Search</button>
    </div>
  </form>
}

function Home({ saved, onSave, notify }: {saved:string[]; onSave:(id:string)=>void; notify:(s:string)=>void}) {
  const currency = useCurrency()
  const areas = KNOWN_AREAS
  const mapProperties = [properties[2],properties[0],properties[1],properties[3],properties[5]]
  return <><Header/><main>
    <section className="home-search-section"><div className="search-container"><SearchForm/></div></section>
    <section className="home-category-section"><div className="home-categories">{HOME_CATEGORIES.map((category,i)=><Link key={category.id} to={category.exploreUrl} className={`home-category ${i===0?'selected':''}`}><Symbol name={category.icon}/><small>{category.name}</small></Link>)}</div></section>
    <section className="hero-section"><div className="hero-inner"><div className="hero-label"><span className="dot"/> BANGALORE · PG & COLIVING</div><h1>Find a place that<br className="hero-break"/> feels like yours.</h1><p className="hero-lede">Discover thoughtfully selected PG accommodations near your college, workplace and the life you're building.</p><div className="hero-buttons"><a href="#featured-pgs" className="btn btn-primary">Explore featured PGs <ArrowRight size={17}/></a><Link className="btn btn-outline" to="/explore">View all Bangalore stays</Link></div><div className="hero-stats"><div><strong>6</strong><small>Sample listings</small></div><div><strong>{areas.length} areas</strong><small>Across Bangalore</small></div><div><strong>{formatMoney(0, currency)}</strong><small>Brokerage fee</small></div></div></div><div className="hero-photo-wrap"><div className="hero-image"><Photo property={properties[0]}/></div><div className="hero-inset"><img src={properties[2].image} alt="Study nook in a Bangalore PG"/></div><p className="hero-caption"><MapPin size={15}/> Koramangala & Indiranagar · Sample stays</p></div></section>
    <section className="home-locations"><div className="home-section-inner"><div className="compact-heading"><h2>Popular Bangalore locations</h2><Link to="/explore">View all</Link></div><div className="location-chips">{areas.map(area=><Link to={`/explore?locality=${encodeURIComponent(area)}`} key={area}>{area}</Link>)}</div></div></section>
    <section className="content-section featured-section" id="featured-pgs"><div className="section-heading"><h2>Featured PG accommodations</h2><Link className="text-link" to="/explore">View all <ArrowRight size={16}/></Link></div><div className="property-grid">{properties.slice(0,4).map(p=><PropertyCard key={p.id} property={p} saved={saved.includes(p.id)} onSave={()=>onSave(p.id)} onNotify={notify}/>)}</div></section>
    <section className="content-section map-promo"><div><h2>Explore Bangalore on the map</h2><p className="section-subtitle">Compare monthly rents across tech corridors, metro stations, and college campuses before scheduling a visit.</p><Link className="btn btn-dark" to="/explore?view=map"><Symbol name="map"/> Open interactive map</Link></div><div className="price-map-panel"><div className="price-map-grid">{mapProperties.map(property=><Link to={`/pg/${property.id}`} className={property.id===properties[0].id?'price-pin active':'price-pin'} key={property.id}>{formatMoney(property.rent, currency)} · {property.locality}</Link>)}</div></div></section>
    <section className="content-section why-section" id="why-nearnest"><div className="why-intro"><h2>Why NearNest</h2><p>Built for clear pricing and calm decision-making when moving to Bangalore.</p></div><div className="why-grid"><Feature title="Document-checked listings" text="Properties clearly display verification status and house rules before you visit." icon="verified_user"/><Feature title="Upfront rent & deposit" text="Monthly rent, security deposit, and meal inclusions are listed separately with zero brokerage." icon="payments"/><Feature title="Direct visit scheduling" text="Book a walkthrough directly with the PG manager for your preferred move-in window." icon="calendar_today"/></div></section>
    <section className="owner-cta" id="owner-cta"><div><h2>List your PG on NearNest</h2><p>Manage rooms, bed availability, and direct tenant enquiries from one owner dashboard.</p></div><Link className="btn btn-primary" to="/owner">List your PG <ArrowRight size={17}/></Link></section>
  </main><Footer/></>
}

function AboutPage() {
  const principles = [
    {icon:'travel_explore',title:'Explore by what matters',text:'Browse sample stays by Bangalore neighbourhood, sharing type, monthly rent, and nearby landmarks.'},
    {icon:'fact_check',title:'Compare the details',text:'Review room features, amenities, availability, and pricing in one place before choosing what to explore.'},
    {icon:'handshake',title:'Make the next step',text:'Save places to revisit, find visit enquiry options, or learn how PG owners can manage listings on NearNest.'},
  ]
  const steps = [
    {number:'01',title:'Discover',text:'Start with an area, commute, or room-sharing preference.'},
    {number:'02',title:'Compare',text:'Review the property details and see what fits your needs.'},
    {number:'03',title:'Connect',text:'Save a place or use its visit enquiry option to take the next step.'},
  ]

  return <><Header/><main className="about-page">
    <section className="about-hero">
      <div className="about-hero-copy">
        <p className="about-eyebrow">ABOUT NEARNEST</p>
        <h1>A place to begin your next chapter.</h1>
        <p>NearNest helps students and working professionals explore PG and co-living options around Bangalore, with the details they need to compare a place before they visit.</p>
        <div className="about-hero-actions">
          <Link className="btn btn-primary" to="/explore">Explore PGs <ArrowRight size={17}/></Link>
          <Link className="btn btn-outline" to="/become-a-host">Become a host</Link>
        </div>
      </div>
      <div className="about-hero-image">
        <img src={properties[0].image} alt="Sample furnished PG bedroom in Bangalore" />
        <span><span className="brand-mark"><MapPin size={18} strokeWidth={2}/></span> Made for finding a place in Bangalore</span>
      </div>
    </section>

    <section className="about-purpose">
      <div className="about-section-heading">
        <p className="about-eyebrow">WHY WE'RE HERE</p>
        <h2>Finding a place should feel clearer, not harder.</h2>
        <p>Moving for work or study comes with enough decisions. NearNest brings accommodation options and practical details together, so you can focus on finding a stay that feels right for your routine and budget.</p>
      </div>
      <div className="about-principles">
        {principles.map(item=><article className="about-principle" key={item.title}>
          <span className="about-principle-icon"><Symbol name={item.icon}/></span>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </article>)}
      </div>
    </section>

    <section className="about-how">
      <div className="about-section-heading">
        <p className="about-eyebrow">HOW NEARNEST WORKS</p>
        <h2>From the first search to the next step.</h2>
      </div>
      <div className="about-steps">
        {steps.map(step=><article className="about-step" key={step.number}>
          <span>{step.number}</span>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </article>)}
      </div>
    </section>

    <section className="about-demo-note">
      <span className="material-symbols-outlined" aria-hidden="true">info</span>
      <p><strong>A note about this demo</strong> NearNest currently shows sample listings and photos for preview purposes. They are demonstration content, not verified or live accommodation offers.</p>
    </section>

    <section className="about-cta">
      <div><p className="about-eyebrow">YOUR NEXT STEP</p><h2>Find a place that feels like yours.</h2><p>Explore sample stays around Bangalore and compare the details that matter to you.</p></div>
      <Link className="btn btn-primary" to="/explore">Explore Bangalore stays <ArrowRight size={17}/></Link>
    </section>
  </main><Footer/></>
}

function Feature({title,text,icon}:{title:string;text:string;icon:string}){const Icon=icon==='verified_user'?ShieldCheck:icon==='payments'?Banknote:Calendar;return <article className="feature-card"><Icon className="feature-icon" size={22} strokeWidth={1.8} aria-hidden="true"/><h3>{title}</h3><p>{text}</p></article>}
function Explore({saved,onSave,notify}:{saved:string[];onSave:(id:string)=>void;notify:(s:string)=>void}) {
  const currency = useCurrency()
  const currencyCfg = CURRENCIES[currency]
  const [searchParams, setSearchParams] = useSearchParams()
  const area = searchParams.get('locality') || ''
  const query = searchParams.get('q') || ''
  const country = searchParams.get('country') || ''
  const stateFilter = searchParams.get('state') || ''
  const city = searchParams.get('city') || ''
  const pin = searchParams.get('pin') || ''
  const room = searchParams.get('room') || ''
  const gender = searchParams.get('gender') || ''
  const moveIn = searchParams.get('moveIn') || ''
  const view = searchParams.get('view') === 'map' ? 'Map' : 'Grid'
  const [minRent,setMinRent]=useState(''); const [maxRent,setMaxRent]=useState(''); const [maxDistance,setMaxDistance]=useState(''); const [food,setFood]=useState(false); const [availableNow,setAvailableNow]=useState(false); const [amenities,setAmenities]=useState<string[]>([]); const [sort,setSort]=useState('Relevance'); const [filtersOpen,setFiltersOpen]=useState(false)
  const [mapRefPoint, setMapRefPoint] = useState<MapReferencePoint | null>(null)

  const updateUrlParams = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next)
  }

  useEffect(() => {
    if (!filtersOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [filtersOpen])

  const minRentINR = minRent ? convertToINR(Number(minRent), currency) : null
  const maxRentINR = maxRent ? convertToINR(Number(maxRent), currency) : null

  const filtered=useMemo(()=>{
    const qLower = query.trim().toLowerCase()
    const result=properties.filter((p)=>{
      const haystack = `${p.name} ${p.locality} ${p.nearby} ${p.city} ${p.state} ${p.country} ${p.pinCode} ${p.address}`.toLowerCase()
      return (!area||p.locality.toLowerCase().includes(area.toLowerCase()))
        && (!country||p.country.toLowerCase().includes(country.trim().toLowerCase()))
        && (!stateFilter||p.state.toLowerCase().includes(stateFilter.trim().toLowerCase()))
        && (!city||p.city.toLowerCase().includes(city.trim().toLowerCase()))
        && (!pin||p.pinCode.includes(pin.trim()))
        && (!qLower||haystack.includes(qLower))
        && (!room||p.room===room)
        && (!gender||p.gender===gender)
        && (minRentINR===null||p.rent>=minRentINR)
        && (maxRentINR===null||p.rent<=maxRentINR)
        && (!maxDistance||p.distance<=Number(maxDistance))
        && (!food||p.food)
        && (!availableNow||(p.beds>0&&!p.availability.toLowerCase().startsWith('from ')))
        && amenities.every(amenity=>p.amenities.includes(amenity))
    })
    if(sort==='Rent: Low to High') result.sort((a,b)=>a.rent-b.rent)
    if(sort==='Rent: High to Low') result.sort((a,b)=>b.rent-a.rent)
    if(sort==='Distance: Nearest') {
      if (mapRefPoint) {
        result.sort((a,b)=>haversineKm(mapRefPoint.lat,mapRefPoint.lng,a.lat,a.lng)-haversineKm(mapRefPoint.lat,mapRefPoint.lng,b.lat,b.lng))
      } else {
        result.sort((a,b)=>a.distance-b.distance)
      }
    }
    return result
  },[area,country,stateFilter,city,pin,query,room,gender,minRentINR,maxRentINR,maxDistance,food,availableNow,amenities,sort,mapRefPoint])
  const toggleAmenity=(amenity:string)=>setAmenities(current=>current.includes(amenity)?current.filter(item=>item!==amenity):[...current,amenity])
  const clear=()=>{
    updateUrlParams({ locality: '', q: '', country: '', state: '', city: '', pin: '', room: '', gender: '', moveIn: '' })
    setMinRent('');setMaxRent('');setMaxDistance('');setFood(false);setAvailableNow(false);setAmenities([])
  }

  const areaOptions = area && !KNOWN_AREAS.includes(area) ? [...KNOWN_AREAS, area] : KNOWN_AREAS
  const activeChips: { key: string; label: string; remove: () => void }[] = []
  if (country) activeChips.push({ key: 'country', label: `Country: ${country}`, remove: () => updateUrlParams({ country: '' }) })
  if (stateFilter) activeChips.push({ key: 'state', label: `State: ${stateFilter}`, remove: () => updateUrlParams({ state: '' }) })
  if (city) activeChips.push({ key: 'city', label: `City: ${city}`, remove: () => updateUrlParams({ city: '' }) })
  if (area) activeChips.push({ key: 'area', label: `Area: ${area}`, remove: () => updateUrlParams({ locality: '' }) })
  if (pin) activeChips.push({ key: 'pin', label: `PIN: ${pin}`, remove: () => updateUrlParams({ pin: '' }) })
  if (query) activeChips.push({ key: 'query', label: `Search: ${query}`, remove: () => updateUrlParams({ q: '' }) })
  if (moveIn) activeChips.push({ key: 'moveIn', label: `Move-in: ${moveIn}`, remove: () => updateUrlParams({ moveIn: '' }) })
  if (room) activeChips.push({ key: 'room', label: room, remove: () => updateUrlParams({ room: '' }) })
  if (gender) activeChips.push({ key: 'gender', label: gender, remove: () => updateUrlParams({ gender: '' }) })
  if (minRentINR !== null) activeChips.push({ key: 'minRent', label: `Min ${formatMoney(minRentINR, currency)}`, remove: () => setMinRent('') })
  if (maxRentINR !== null) activeChips.push({ key: 'maxRent', label: `Max ${formatMoney(maxRentINR, currency)}`, remove: () => setMaxRent('') })
  if (maxDistance) activeChips.push({ key: 'maxDist', label: `Within ${maxDistance} km`, remove: () => setMaxDistance('') })
  if (food) activeChips.push({ key: 'food', label: 'Meals included', remove: () => setFood(false) })
  if (availableNow) activeChips.push({ key: 'avail', label: 'Available now', remove: () => setAvailableNow(false) })
  amenities.forEach((item) => activeChips.push({ key: `am-${item}`, label: item, remove: () => toggleAmenity(item) }))

  return <><Header/><section className="explore-top"><div className="explore-top-inner"><div><h1>Explore PGs in Bangalore</h1><p>Search by country, state, city, area, PIN code, college, or tech park.</p></div><ExploreSearchForm key={`${area}|${query}`} initialArea={area} initialQuery={query} onSearch={(nextArea,nextQuery)=>updateUrlParams({ locality: nextArea, q: nextQuery })}/></div></section><main className="explore-page"><div className="explore-toolbar"><span><strong>{filtered.length}</strong> {filtered.length===1?'listing':'listings'} {area&&`in ${area}`}</span><div className="toolbar-controls"><button type="button" className="btn btn-outline mobile-filter" onClick={()=>setFiltersOpen(true)}><SlidersHorizontal size={16}/> Filters{activeChips.length>0?` (${activeChips.length})`:''}</button><label className="sort-select"><span className="sort-label">Sort by </span><select value={sort} onChange={e=>setSort(e.target.value)}><option>Relevance</option><option>Rent: Low to High</option><option>Rent: High to Low</option><option>Distance: Nearest</option></select></label><div className="view-toggle"><button type="button" onClick={()=>updateUrlParams({ view: '' })} className={view==='Grid'?'selected':''}>Grid</button><button type="button" onClick={()=>updateUrlParams({ view: 'map' })} className={view==='Map'?'selected':''}>Map</button></div></div></div>
    {activeChips.length > 0 && (
      <div className="active-filter-chips" aria-label="Active filters">
        {activeChips.map((chip) => (
          <button type="button" key={chip.key} className="filter-chip" onClick={chip.remove}>
            <span>{chip.label}</span>
            <X size={13} aria-hidden="true"/>
          </button>
        ))}
        {activeChips.length > 1 && (
          <button type="button" className="filter-chip-clear" onClick={clear}>Clear all</button>
        )}
      </div>
    )}
    <div className="results-layout">
      {filtersOpen && <div className="filter-backdrop" onClick={() => setFiltersOpen(false)} role="presentation"/>}
      <aside className={`filter-panel ${filtersOpen?'open':''}`} aria-label="Property filters">
        <div className="filter-head"><h2>Filters</h2><button type="button" onClick={clear} className="text-button">Clear all</button><button type="button" className="filter-close" aria-label="Close filters" onClick={()=>setFiltersOpen(false)}><X size={20}/></button></div>
        <div className="filter-scroll-body">
          <FilterGroup title="Global location">
            <div className="global-loc-filters">
              <input placeholder="Country (e.g. India)" value={country} onChange={e=>updateUrlParams({ country: e.target.value })}/>
              <input placeholder="State (e.g. Karnataka)" value={stateFilter} onChange={e=>updateUrlParams({ state: e.target.value })}/>
              <input placeholder="City (e.g. Bangalore)" value={city} onChange={e=>updateUrlParams({ city: e.target.value })}/>
              <input placeholder="PIN code (e.g. 560038)" inputMode="numeric" maxLength={6} value={pin} onChange={e=>updateUrlParams({ pin: e.target.value.replace(/\D/g,'') })}/>
            </div>
          </FilterGroup>
          <FilterGroup title="Locality"><select value={area} onChange={e=>updateUrlParams({ locality: e.target.value })}><option value="">All areas</option>{areaOptions.map(x=><option key={x}>{x}</option>)}</select></FilterGroup>
          <FilterGroup title={`Monthly budget (${currencyCfg.symbol})`}><div className="range-inputs"><input type="number" min="0" placeholder="Min" value={minRent} onChange={e=>setMinRent(e.target.value)}/><input type="number" min="0" placeholder="Max" value={maxRent} onChange={e=>setMaxRent(e.target.value)}/></div></FilterGroup>
          <FilterGroup title="Room sharing">{['Single Sharing','Double Sharing','Triple Sharing','Private Room'].map(type=><label className="check-row" key={type}><input type="checkbox" checked={room===type} onChange={()=>updateUrlParams({ room: room===type?'':type })}/>{type}</label>)}</FilterGroup>
          <FilterGroup title="Gender policy"><select value={gender} onChange={e=>updateUrlParams({ gender: e.target.value })}><option value="">Any preference</option>{['Girls PG','Boys PG','Unisex PG'].map(x=><option key={x}>{x}</option>)}</select></FilterGroup>
          <FilterGroup title="Distance & essentials"><select value={maxDistance} onChange={e=>setMaxDistance(e.target.value)}><option value="">Any distance</option><option value="0.6">Within 600 m</option><option value="1">Within 1 km</option></select><label className="check-row"><input type="checkbox" checked={food} onChange={e=>setFood(e.target.checked)}/> Food / meals included</label><label className="check-row"><input type="checkbox" checked={availableNow} onChange={e=>setAvailableNow(e.target.checked)}/> Available now only</label></FilterGroup>
          <FilterGroup title="Amenities">{EXPLORE_AMENITIES.map(item=><label className="check-row" key={item}><input type="checkbox" checked={amenities.includes(item)} onChange={()=>toggleAmenity(item)}/>{item}</label>)}</FilterGroup>
          <p className="filter-disclaimer">Filters apply to the sample listings shown here.</p>
        </div>
        <div className="mobile-filter-action">
          <button type="button" className="btn btn-outline" onClick={clear}>Clear all</button>
          <button type="button" className="btn btn-primary" onClick={()=>setFiltersOpen(false)}>Show {filtered.length} stays</button>
        </div>
      </aside>
      <div className={`results-content ${view==='Map'?'map-view':''}`}>{view==='Map'&&<div className="results-map-interactive"><InteractiveMap items={filtered} height={420} referencePoint={mapRefPoint} onReferenceChange={setMapRefPoint} ariaLabel="Bangalore PG search map"/></div>}<div className="property-grid explore-grid">{filtered.map(p=><PropertyCard key={p.id} property={p} saved={saved.includes(p.id)} onSave={()=>onSave(p.id)} onNotify={notify} distanceLabel={mapRefPoint?`${formatDistanceKm(haversineKm(mapRefPoint.lat,mapRefPoint.lng,p.lat,p.lng))} from ${mapRefPoint.name}`:undefined}/>)}</div>{filtered.length===0&&<div className="empty-state"><Search size={28}/><h2>No PGs match your filters</h2><p>Try broadening your search or clearing some filters.</p><button type="button" className="btn btn-outline" onClick={clear}>Clear all filters</button></div>}</div>
    </div>
  </main><Footer/></>
}
function FilterGroup({title,children}:{title:string;children:ReactNode}){return <section className="filter-group"><h3>{title}</h3>{children}</section>}

type RoomTierOption = { type: string; rent: number; deposit: number }

function getRoomOptionsForProperty(property: Property & { hostRooms?: HostRoom[] }): RoomTierOption[] {
  if (property.hostRooms && property.hostRooms.length > 0) {
    return property.hostRooms.map((item) => ({
      type: item.type,
      rent: Number(item.rent) || 0,
      deposit: Number(item.deposit) || 0,
    }))
  }
  const weights: Record<string, number> = {
    'Private Room': 1,
    'Single Sharing': 1,
    'Double Sharing': 0.72,
    'Triple Sharing': 0.55,
  }
  const tiers = property.room === 'Private Room'
    ? ['Private Room', 'Double Sharing', 'Triple Sharing']
    : ['Single Sharing', 'Double Sharing', 'Triple Sharing']
  const baseWeight = weights[property.room] ?? 1
  const baseRent = property.rent / baseWeight
  const baseDeposit = property.deposit / baseWeight
  return tiers.map((type) => {
    if (type === property.room) return { type, rent: property.rent, deposit: property.deposit }
    const weight = weights[type] ?? 1
    return {
      type,
      rent: Math.round((baseRent * weight) / 100) * 100,
      deposit: Math.round((baseDeposit * weight) / 100) * 100,
    }
  })
}

function NotFound() {
  return (
    <>
      <Header />
      <main className="saved-page">
        <div className="empty-state saved-empty">
          <span className="empty-heart"><MapPin /></span>
          <h1>Page not found</h1>
          <p>The page you are looking for does not exist or may have moved.</p>
          <div className="not-found-actions">
            <Link className="btn btn-primary" to="/">Go to Home</Link>
            <Link className="btn btn-outline" to="/explore">Explore PGs</Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

function Details({saved,onSave,notify}:{saved:string[];onSave:(id:string)=>void;notify:(s:string)=>void}){
  const currency = useCurrency()
  const compareIds = useCompareIds()
  const user = useDemoUser()
  useSampleBedsRevision()
  const {id}=useParams(); const property=resolvePropertyById(id)
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10))
  const [room,setRoom]=useState(property?.room || 'Single Sharing'); const [moveIn,setMoveIn]=useState('Immediate'); const [phone,setPhone]=useState(() => user?.mobile || ''); const [gallery,setGallery]=useState(0)
  const [cardMode,setCardMode]=useState<'visit'|'book'>('visit')
  const [bookMoveIn,setBookMoveIn]=useState(todayStr)
  const [bookName,setBookName]=useState(() => user ? getUserDisplayLabel(user) : '')
  const [bookNote,setBookNote]=useState('')
  const [bookingDone,setBookingDone]=useState(false)
  const [prevPropertyId, setPrevPropertyId] = useState(property?.id ?? id)
  const touchStartX = useRef<number | null>(null)
  const visitCardRef = useRef<HTMLElement>(null)

  const currentKey = property?.id ?? id
  if (prevPropertyId !== currentKey) {
    setPrevPropertyId(currentKey)
    setRoom(property?.room || 'Single Sharing')
    setGallery(0)
    setBookingDone(false)
  }

  if (!property) {
    return (
      <>
        <Header />
        <main className="details-page">
          <div className="empty-state saved-empty">
            <Search size={28} />
            <h1>PG listing not found</h1>
            <p>We could not find an accommodation listing for this link.</p>
            <div className="not-found-actions">
              <Link className="btn btn-primary" to="/explore">Explore PGs</Link>
              <Link className="btn btn-outline" to="/">Go to Home</Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const roomOptions = getRoomOptionsForProperty(property)
  const activeRoomOption = roomOptions.find((option) => option.type === room) ?? roomOptions[0]
  const availableBeds = property.isHostListing ? property.beds : getSamplePropertyBeds(property.id, property.beds)
  const images = property.images
  const safeGallery = images.length > 0 ? Math.min(gallery, images.length - 1) : 0
  const sideImages = images.slice(0, 4)
  const galleryCountClass = `gallery-count-${Math.min(images.length, 4)}`
  const detailAmenities = [
    ...property.amenities,
    ...(property.food && !property.amenities.some((item) => /food|meal/i.test(item)) ? ['Meals available'] : []),
    ...(!property.amenities.some((item) => /lounge/i.test(item)) ? ['Common lounge'] : []),
  ]

  const submit=(event:FormEvent)=>{
    event.preventDefault()
    if(phone.replace(/\D/g,'').length<10){notify('Enter a valid 10-digit phone number.');return}
    submitEnquiry({
      propertyId: property.id,
      phone,
      room: activeRoomOption.type,
      moveIn,
      ...(user ? { tenantId: user.id, tenantName: getUserDisplayLabel(user), tenantEmail: user.email || undefined } : {}),
    })
    setPhone('')
    notify('Visit request saved in this demo.')
  }

  const submitBooking=(event:FormEvent)=>{
    event.preventDefault()
    if(availableBeds <= 0){notify('No beds are currently available for booking.');return}
    const cleanName = bookName.trim()
    if(cleanName.length < 2){notify('Enter your full name to request a booking.');return}
    if(phone.replace(/\D/g,'').length<10){notify('Enter a valid 10-digit phone number.');return}
    if(!bookMoveIn){notify('Choose a preferred move-in date.');return}
    createBookingRequest({
      propertyId: property.id,
      room: activeRoomOption.type,
      moveInDate: bookMoveIn,
      rentINR: activeRoomOption.rent,
      depositINR: activeRoomOption.deposit,
      tenantId: user?.id || 'guest-tenant',
      tenantName: cleanName,
      phone,
      ...(bookNote.trim() ? { note: bookNote.trim() } : {}),
    })
    setBookNote('')
    setBookingDone(true)
    notify('Demo booking request submitted (no payment charged).')
  }

  const nextSlide = () => { if (images.length > 1) setGallery((g) => (g + 1) % images.length) }
  const prevSlide = () => { if (images.length > 1) setGallery((g) => (g + images.length - 1) % images.length) }
  const scrollToVisit = () => {
    visitCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const input = visitCardRef.current?.querySelector('input')
    if (input) window.setTimeout(() => input.focus({ preventScroll: true }), 420)
  }

  const handleShare = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href)
        notify('Link copied to clipboard.')
        return
      }
    } catch {
      // Fallback notice when clipboard permission is unavailable.
    }
    notify('Copy the page URL from your browser address bar.')
  }

  const compared = compareIds.includes(property.id)
  const handleCompare = () => {
    const result = toggleCompareId(property.id)
    if (result.limitReached) notify('You can compare up to 4 PGs at a time.')
    else if (result.added) notify(`${property.name} added to compare (${result.ids.length}/4).`)
    else notify(`${property.name} removed from compare.`)
  }
  const fullAddress = [property.address, property.locality, property.city, property.state, property.country].filter(Boolean).join(', ') + (property.pinCode ? ` - ${property.pinCode}` : '')

  return <><Header/><main className="details-page">
    <div className="detail-breadcrumb"><Link to="/explore"><ArrowLeft size={16}/> Back to Explore PGs</Link><div className="detail-top-actions"><button type="button" className={`detail-compare-btn ${compared?'active':''}`} aria-pressed={compared} onClick={handleCompare}><GitCompareArrows size={15}/> {compared?'Compared':'Compare'}</button><button type="button" onClick={handleShare}><Share2 size={16}/> Share</button></div></div>
    <div className="detail-heading"><div><h1>{property.name}</h1><p className="section-subtitle"><MapPin size={14} aria-hidden="true"/> {fullAddress}{!property.isHostListing ? ' (Sample address)' : ''}</p></div><SaveButton active={saved.includes(property.id)} onClick={()=>onSave(property.id)}/></div>
    <div
      className={`gallery ${galleryCountClass}`}
      onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return
        const diff = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current
        if (Math.abs(diff) > 40) {
          if (diff < 0) nextSlide()
          else prevSlide()
        }
        touchStartX.current = null
      }}
    >
      {images.length > 0 ? (
        <>
          <img src={images[safeGallery]} alt={`${property.name} room view ${safeGallery + 1}`} onError={e=>e.currentTarget.style.visibility='hidden'}/>
          {images.length > 1 && (
            <>
              <div className="gallery-side">
                {sideImages.map((img, i) => (
                  <button
                    type="button"
                    key={`${img}-${i}`}
                    className={`gallery-thumb ${i === safeGallery ? 'active' : ''}`}
                    aria-label={`View photo ${i + 1}`}
                    onClick={() => setGallery(i)}
                  >
                    <img src={img} alt={`${property.name} view ${i + 1}`} onError={e=>e.currentTarget.style.visibility='hidden'}/>
                  </button>
                ))}
              </div>
              <div className="gallery-controls">
                <button type="button" onClick={prevSlide} aria-label="Previous photo"><ArrowLeft size={14}/></button>
                <span>{safeGallery + 1} / {images.length}</span>
                <button type="button" onClick={nextSlide} aria-label="Next photo"><ArrowRight size={14}/></button>
              </div>
              <div className="gallery-dots" aria-hidden="true">
                {images.map((img, i) => (
                  <button type="button" key={`${img}-dot-${i}`} className={i === safeGallery ? 'active' : ''} onClick={() => setGallery(i)}/>
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="gallery-empty">
          <ImageOff size={28} aria-hidden="true"/>
          <span>No property photos uploaded yet</span>
        </div>
      )}
    </div>
    <div className="details-columns">
      <div className="details-main">
        <section className="detail-section"><div className="host-summary"><div className="host-avatar"><CircleUserRound size={22}/></div><div className="host-summary-copy"><h2>{property.isHostListing ? (property.hostOwnerName || 'PG Host') : 'Demo Property Manager'}</h2><p className="muted">{property.isHostListing ? 'Host-submitted demo listing · Contact details remain hidden until backend verification.' : 'Sample listing preview · Contact details are not exposed in this demo.'}</p></div><Link className="btn btn-outline host-chat-btn" to={`/account/messages?property=${encodeURIComponent(property.id)}`}><MessageSquare size={15} aria-hidden="true"/> Chat with owner</Link></div><p className="detail-description">{property.description} Listing information is sample content for this preview.</p></section>
        <section className="detail-section"><h2>Room sharing options</h2><div className="room-options">{roomOptions.map((option)=><button type="button" key={option.type} className={`room-option ${activeRoomOption.type===option.type?'selected':''}`} onClick={()=>setRoom(option.type)}><span>{option.type}</span><strong>{formatMoney(option.rent, currency)}<small> /mo</small></strong><small>{formatMoney(option.deposit, currency)} deposit</small></button>)}</div></section>
        <CostCalculator key={`${property.id}-${activeRoomOption.type}`} rentINR={activeRoomOption.rent} depositINR={activeRoomOption.deposit} foodIncluded={property.food} roomType={activeRoomOption.type} />
        <section className="detail-section"><h2>Included amenities</h2><div className="amenity-grid">{detailAmenities.map(x=><span key={x}><Check size={16}/>{x}</span>)}</div></section>
        <section className="detail-section"><h2>House rules & terms</h2><div className="rules-list"><p><Check/> Move-in date: flexible options available</p><p><Check/> Security deposit shown for each room type</p><p><CircleHelp/> Contact the property before making plans</p></div></section>
        <ReviewsSection propertyId={property.id} notify={notify} />
        <section className="detail-section"><h2>{property.locality} neighbourhood</h2><InteractiveMap items={[property]} single height={260} ariaLabel={`${property.name} neighbourhood map`}/></section>
      </div>
      <aside className="visit-card" id="visit-form" ref={visitCardRef}>
        <div className="visit-price"><strong>{formatMoney(activeRoomOption.rent, currency)}</strong> / month</div>
        <p className="availability"><span className="dot"/>{availableBeds} {availableBeds===1?'bed':'beds'} left · Sample availability</p>
        <div className="visit-mode-toggle" role="tablist" aria-label="Request type">
          <button type="button" role="tab" aria-selected={cardMode==='visit'} className={cardMode==='visit'?'active':''} onClick={()=>{setCardMode('visit');setBookingDone(false)}}>Request visit</button>
          <button type="button" role="tab" aria-selected={cardMode==='book'} className={cardMode==='book'?'active':''} onClick={()=>setCardMode('book')}>Book room</button>
        </div>
        {cardMode==='visit' ? (
          <form onSubmit={submit}>
            <label>Room type<select value={activeRoomOption.type} onChange={e=>setRoom(e.target.value)}>{roomOptions.map((option)=><option key={option.type}>{option.type}</option>)}</select></label>
            <label>Move-in date<select value={moveIn} onChange={e=>setMoveIn(e.target.value)}><option>Immediate</option><option>Next month</option><option>Within 60 days</option></select></label>
            <label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="10-digit mobile number" inputMode="numeric" maxLength={14}/></label>
            <button type="submit" className="btn btn-primary full">Request visit</button>
          </form>
        ) : (
          <form onSubmit={submitBooking}>
            <label>Room type<select value={activeRoomOption.type} onChange={e=>setRoom(e.target.value)}>{roomOptions.map((option)=><option key={option.type}>{option.type}</option>)}</select></label>
            <label>Move-in date<input type="date" min={todayStr} value={bookMoveIn} onChange={e=>setBookMoveIn(e.target.value)} required/></label>
            <label>Full name<input value={bookName} onChange={e=>setBookName(e.target.value)} placeholder="Your full name" required/></label>
            <label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="10-digit mobile number" inputMode="numeric" maxLength={14} required/></label>
            <label>Optional note<textarea rows={2} value={bookNote} onChange={e=>setBookNote(e.target.value)} placeholder="Questions about food, parking, or check-in time..." maxLength={240}/></label>
            {availableBeds<=0 && <p className="form-error" role="status">No beds currently available — try requesting a visit for the waitlist.</p>}
            <button type="submit" className="btn btn-primary full" disabled={availableBeds<=0}>Submit booking request</button>
            {bookingDone && (
              <div className="booking-confirm-banner" role="status">
                <span>Booking request saved (no payment charged).</span>
                <Link to="/account/bookings">Track in My Bookings →</Link>
              </div>
            )}
          </form>
        )}
        <p className="fine-print">{cardMode==='book'?'Demo booking request — no payment is charged. Stored in this browser only.':'This demo stores your request in this browser only.'}</p>
      </aside>
    </div>
  </main>
  <div className="mobile-sticky-visit">
    <div>
      <strong>{formatMoney(activeRoomOption.rent, currency)}<small> / mo</small></strong>
      <span>{availableBeds} {availableBeds===1?'bed':'beds'} left · {activeRoomOption.type}</span>
    </div>
    <button type="button" className="btn btn-primary" onClick={scrollToVisit}>{cardMode==='book'?'Book room':'Request visit'}</button>
  </div>
  <Footer/></>
}

function Wishlist({saved,onSave}:{saved:string[];onSave:(id:string)=>void}){const list=saved.map((id)=>resolvePropertyById(id)).filter((item): item is Property => Boolean(item));return <><Header/><main className="saved-page"><div className="page-heading"><h1>Saved PGs</h1></div>{list.length?<div className="property-grid">{list.map(p=><PropertyCard key={p.id} property={p} saved onSave={()=>onSave(p.id)}/>)}</div>:<div className="empty-state saved-empty"><span className="empty-heart"><Heart/></span><h2>No saved PGs yet</h2><p>Save a place you like and it will show up here.</p><Link className="btn btn-outline" to="/explore">Browse more PGs <ArrowRight size={16}/></Link></div>}</main><Footer/></>}

function Auth({notify}:{notify:(s:string)=>void}){
  const {mode}=useParams();
  if (mode !== 'login' && mode !== 'register' && mode !== 'forgot') return <NotFound />
  return <AuthForm key={mode} mode={mode} notify={notify} />
}

function AuthForm({mode,notify}:{mode:'login'|'register'|'forgot';notify:(s:string)=>void}){
  const navigate=useNavigate();
  const tab = mode === 'register' ? 'signup' : mode === 'forgot' ? 'forgot' : 'login'
  const [authMethod,setAuthMethod]=useState<'email'|'phone'>('email');
  const [role,setRole]=useState('Tenant');
  const [showPass,setShowPass]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [resetSent,setResetSent]=useState(false);
  const [phoneInput,setPhoneInput]=useState('');
  const [phoneName,setPhoneName]=useState('');
  const [otpSent,setOtpSent]=useState(false);
  const [otpInput,setOtpInput]=useState('');
  const [googleOpen,setGoogleOpen]=useState(false);
  const [googleEmail,setGoogleEmail]=useState('demo.user@gmail.com');
  const [googleName,setGoogleName]=useState('Google Demo User');
  const [googleError,setGoogleError]=useState('');
  const submitTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (submitTimerRef.current !== null) window.clearTimeout(submitTimerRef.current)
  }, [])

  useEffect(() => {
    if (!googleOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setGoogleOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [googleOpen])

  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    setError('');
    setResetSent(false);

    if (tab !== 'forgot' && authMethod === 'phone') {
      const digits = phoneInput.replace(/\D/g, '');
      if (digits.length !== 10) { setError('Enter a valid 10-digit mobile number.'); return; }
      if (tab === 'signup' && phoneName.trim().length < 2) { setError('Enter your full name.'); return; }
      if (!otpSent) {
        setOtpSent(true);
        notify(`Demo OTP ready: ${DEMO_OTP_CODE} (no SMS sent).`);
        return;
      }
      if (otpInput.trim() !== DEMO_OTP_CODE) {
        setError(`Enter the demo OTP code (${DEMO_OTP_CODE}).`);
        return;
      }
      setLoading(true);
      if (submitTimerRef.current !== null) window.clearTimeout(submitTimerRef.current);
      submitTimerRef.current = window.setTimeout(() => {
        setLoading(false);
        loginUserWithPhone(digits, role, tab === 'signup' ? phoneName.trim() : undefined);
        notify('Demo phone sign-in saved on this device.');
        navigate(role === 'PG Owner' ? '/host/dashboard' : '/');
      }, 450);
      return;
    }

    const form=new FormData(e.currentTarget);
    const email=String(form.get('email') || '').trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError('Enter a valid email address.');return}
    if(tab==='forgot'){
      setResetSent(true)
      notify('Password reset is not connected in this demo.')
      return
    }
    const password=String(form.get('password') || '');
    if(password.length<8){setError('Password must be at least 8 characters.');return}
    const fullName=String(form.get('name') || '').trim();
    if(tab==='signup'&&fullName.length<2){setError('Enter your full name.');return}
    setLoading(true);
    if (submitTimerRef.current !== null) window.clearTimeout(submitTimerRef.current)
    submitTimerRef.current = window.setTimeout(()=>{
      setLoading(false);
      (tab==='signup'?registerUser:loginUser)(email,role,tab==='signup'?fullName:undefined);
      notify('Demo sign-in saved on this device.');
      navigate(role==='PG Owner' ? '/host/dashboard' : '/');
    },650)
  }

  const submitGoogleDemo = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setGoogleError('');
    const email = googleEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setGoogleError('Enter a valid email address for the demo session.');
      return;
    }
    loginUserWithGoogleDemo(email, role, googleName.trim() || 'Google Demo User');
    setGoogleOpen(false);
    notify('Simulated Google sign-in saved on this device.');
    navigate(role === 'PG Owner' ? '/host/dashboard' : '/');
  }

  return <><Header minimal/><main className="auth-page"><div className="auth-card"><div className="auth-form-wrap">
    <h1>{tab==='login'?'Welcome back to NearNest':tab==='signup'?'Create your account':'Reset your password'}</h1>
    {tab!=='forgot' && <div className="auth-tabs"><span className={`auth-tabs-indicator ${tab==='signup'?'signup':''}`} aria-hidden="true"/><button type="button" className={tab==='login'?'selected':''} aria-pressed={tab==='login'} onClick={()=>navigate('/auth/login')}>Login</button><button type="button" className={tab==='signup'?'selected':''} aria-pressed={tab==='signup'} onClick={()=>navigate('/auth/register')}>Sign up</button></div>}
    {tab!=='forgot' && (
      <div className="auth-method-toggle" role="group" aria-label="Authentication method">
        <button type="button" className={authMethod==='email'?'active':''} aria-pressed={authMethod==='email'} onClick={()=>{setAuthMethod('email');setError('');setOtpSent(false);setOtpInput('')}}>Email</button>
        <button type="button" className={authMethod==='phone'?'active':''} aria-pressed={authMethod==='phone'} onClick={()=>{setAuthMethod('phone');setError('')}}>Phone OTP</button>
      </div>
    )}
    <form onSubmit={submit} noValidate>
      {tab!=='forgot' && authMethod==='phone' ? (
        <div key="auth-phone-fields" className="auth-fields-group">
          {tab==='signup'&&<label>Full name<input key="phone-name" value={phoneName} onChange={e=>setPhoneName(e.target.value)} placeholder="Your full name" autoComplete="name" required/></label>}
          <label>Mobile number
            <span className="phone-input-wrap">
              <span className="phone-prefix">+91</span>
              <input key="phone-number" value={phoneInput} onChange={e=>{setPhoneInput(e.target.value.replace(/\D/g,'').slice(0,10));if(otpSent){setOtpSent(false);setOtpInput('')}}} placeholder="10-digit mobile number" inputMode="numeric" maxLength={10} autoComplete="tel" required/>
            </span>
          </label>
          {otpSent && (
            <>
              <p className="auth-info demo-otp-note" role="status">Demo OTP: <strong>{DEMO_OTP_CODE}</strong> (local simulation — no real SMS sent)</p>
              <label>Enter 6-digit OTP<input key="phone-otp" value={otpInput} onChange={e=>setOtpInput(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="123456" inputMode="numeric" maxLength={6} autoComplete="one-time-code" required/></label>
            </>
          )}
        </div>
      ) : (
        <div key="auth-email-fields" className="auth-fields-group">
          {tab==='signup'&&<label>Full name<input key="email-name" name="name" placeholder="Your full name" autoComplete="name" required/></label>}
          <label>Email address<input key="email-address" name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>
          {tab!=='forgot'&&<label>Password<span className="password-control"><input key="email-password" name="password" type={showPass?'text':'password'} placeholder="At least 8 characters" autoComplete={tab==='login'?'current-password':'new-password'} required/><button type="button" aria-label={showPass?'Hide password':'Show password'} aria-pressed={showPass} onClick={()=>setShowPass(!showPass)}>{showPass?'Hide':'Show'}</button></span></label>}
          {tab==='login'&&<Link className="forgot-link" to="/auth/forgot">Forgot password?</Link>}
        </div>
      )}
      {tab!=='forgot'&&<div className="role-picker"><span>I am joining as</span>{['Tenant','PG Owner'].map(x=><button type="button" key={x} className={role===x?'active':''} onClick={()=>setRole(x)}>{x}</button>)}</div>}
      {error&&<p className="form-error" role="alert">{error}</p>}
      {resetSent&&<p className="auth-info" role="status">Password reset is not connected in this local demo. No reset email was sent.</p>}
      <button type="submit" className="btn btn-primary full" disabled={loading}>
        {loading ? 'Please wait…'
          : tab==='forgot' ? 'Send reset link'
          : authMethod==='phone' ? (otpSent ? (tab==='signup'?'Verify & Create account':'Verify & Sign in') : 'Send demo OTP')
          : tab==='login' ? 'Sign in to NearNest' : 'Create account'}
      </button>
      {tab!=='forgot' && authMethod==='phone' && otpSent && (
        <button type="button" className="btn btn-outline full" onClick={()=>{setOtpInput('');setError('');notify(`Demo OTP resent: ${DEMO_OTP_CODE}`)}}>Resend demo OTP</button>
      )}
      {tab==='forgot'&&<button type="button" className="btn btn-outline full" onClick={()=>navigate('/auth/login')}>Back to login</button>}
    </form>
    {tab!=='forgot'&&<><div className="auth-divider"><span>or</span></div><button type="button" className="btn btn-outline full" onClick={()=>{setGoogleError('');setGoogleOpen(true)}}><span className="google-g">G</span>Continue with Google (Demo)</button></>}
    <p className="auth-disclaimer">Demo authentication only. No account is created on a server.</p>
  </div></div></main>
  {googleOpen && (
    <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setGoogleOpen(false)}}>
      <section className="listing-modal google-demo-modal" role="dialog" aria-modal="true" aria-labelledby="google-demo-title">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">DEMO SIMULATION</p>
            <h2 id="google-demo-title">Continue with Google</h2>
          </div>
          <button type="button" aria-label="Close" onClick={()=>setGoogleOpen(false)}><X/></button>
        </div>
        <p className="auth-info">Simulated Google sign-in — no real OAuth server is connected. Pick a demo account to continue locally.</p>
        <form onSubmit={submitGoogleDemo} noValidate>
          <label>Display name<input value={googleName} onChange={e=>setGoogleName(e.target.value)} placeholder="Google Demo User"/></label>
          <label>Demo email<input type="email" value={googleEmail} onChange={e=>setGoogleEmail(e.target.value)} placeholder="demo.user@gmail.com" required/></label>
          <div className="role-picker"><span>I am joining as</span>{['Tenant','PG Owner'].map(x=><button type="button" key={x} className={role===x?'active':''} onClick={()=>setRole(x)}>{x}</button>)}</div>
          {googleError && <p className="form-error" role="alert">{googleError}</p>}
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={()=>setGoogleOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Continue as demo user</button>
          </div>
        </form>
      </section>
    </div>
  )}
  <Footer/></>
}

const SAMPLE_OWNER_PROPERTIES = [properties[1], properties[0], properties[4]]

function Owner({notify}:{notify:(s:string)=>void}) {
  const currency = useCurrency()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const user = useDemoUser()
  const allHostProperties = useHostProperties()
  const bookings = useBookings()
  const threads = useChatThreads()
  useSampleBedsRevision()
  const hostProperties = useMemo(
    () => user ? allHostProperties.filter((property) => property.ownerId === user.id) : allHostProperties,
    [allHostProperties, user],
  )
  const [modal,setModal]=useState(false)
  const [modalError,setModalError]=useState('')
  const [bedTarget,setBedTarget]=useState<{kind:'sample';property:Property;beds:number}|{kind:'host';property:HostProperty;beds:number}|null>(null)
  const [bedInput,setBedInput]=useState('')
  const [bedError,setBedError]=useState('')
  const [listings,setListings]=useState(getOwnerListings)
  const [enquiries,setEnquiries]=useState(getEnquiries)

  useEffect(() => {
    const tab = searchParams.get('tab')
    const targetId = tab === 'properties' ? 'listings' : tab === 'enquiries' ? 'enquiries' : tab === 'bookings' ? 'bookings' : tab === 'messages' ? 'messages' : ''
    if (targetId) {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [searchParams])

  useEffect(() => {
    if (!modal && !bedTarget) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModal(false)
        setModalError('')
        setBedTarget(null)
        setBedError('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [modal, bedTarget])

  const openListingModal = () => { setModalError(''); setModal(true) }
  const closeListingModal = () => { setModal(false); setModalError('') }
  const openBedModal = (target: {kind:'sample';property:Property;beds:number}|{kind:'host';property:HostProperty;beds:number}) => {
    setBedTarget(target)
    setBedInput(String(target.beds))
    setBedError('')
  }
  const closeBedModal = () => { setBedTarget(null); setBedError('') }

  const addListing=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    setModalError('')
    const data=Object.fromEntries(new FormData(event.currentTarget).entries()) as {name:string;locality:string;room:string;rent:string}
    const name=String(data.name||'').trim()
    const locality=String(data.locality||'').trim()
    const rentValue=Number(data.rent)
    if(name.length<2){setModalError('Enter a PG name with at least 2 characters.');return}
    if(!locality){setModalError('Choose a Bangalore locality.');return}
    if(!Number.isFinite(rentValue)||rentValue<=0){setModalError('Enter a valid monthly rent greater than 0.');return}
    setListings(saveOwnerListing({...data,name,locality,rent:String(Math.round(rentValue))}))
    closeListingModal()
    notify('Sample listing saved in this browser.')
  }
  const removeListing=(index:number)=>setListings(removeOwnerListing(index))
  const saveBedsUpdate=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    if(!bedTarget)return
    const trimmed=bedInput.trim()
    const next=Number(trimmed)
    if(!trimmed||!Number.isInteger(next)||next<0){setBedError('Enter a whole number of 0 or more.');return}
    if(bedTarget.kind==='sample'){
      setSamplePropertyBeds(bedTarget.property.id, next)
    }else if(bedTarget.property.rooms.length>0){
      const updatedRooms = bedTarget.property.rooms.map((room, index) => index === 0 ? { ...room, availableBeds: String(next), totalBeds: String(Math.max(Number(room.totalBeds) || 0, next)) } : { ...room, availableBeds: '0' })
      updateHostProperty(bedTarget.property.id, bedTarget.property.ownerId, { rooms: updatedRooms })
    }
    closeBedModal()
    notify('Available beds updated in this demo.')
  }
  const removeHostListing=(property: HostProperty)=>{
    deleteHostProperty(property.id, property.ownerId)
  }
  const contact=(index:number)=>{
    if(enquiries[index]?.contacted || enquiries[index]?.status==='Contacted')return
    setEnquiries(updateEnquiry(index,{contacted:true,status:'Contacted'}))
    notify('Enquiry marked as contacted in this demo.')
  }

  const setBookingState = (id: string, status: BookingStatus) => {
    updateBookingStatus(id, status)
    notify(`Booking marked as ${status} in this demo.`)
  }

  const activeSampleCount = 2
  const activeHostCount = hostProperties.filter((property) => property.status === 'Active').length
  const activeListingsCount = activeSampleCount + activeHostCount
  const totalListingsCount = SAMPLE_OWNER_PROPERTIES.length + hostProperties.length + listings.length
  const pendingOrDraftCount = totalListingsCount - activeListingsCount
  const totalSampleBeds = SAMPLE_OWNER_PROPERTIES.reduce((sum, property) => sum + getSamplePropertyBeds(property.id, property.beds), 0)
  const totalHostBeds = hostProperties.reduce((sum, property) => sum + property.rooms.reduce((roomSum, room) => roomSum + (Number(room.availableBeds) || 0), 0), 0)
  const totalAvailableBeds = totalSampleBeds + totalHostBeds
  const pendingBookingsCount = bookings.filter((item) => item.status === 'Pending').length
  const unreadOwnerMessages = threads.reduce((sum, thread) => sum + thread.unreadForOwner, 0)

  return <><Header host/><main className="owner-layout">
    <aside className="owner-sidebar" aria-label="Dashboard navigation"><Link to="/owner" className="owner-side-link active"><LayoutDashboard size={17}/>Overview</Link><a href="#listings" className="owner-side-link"><Building2 size={17}/>My PG listings</a><a href="#bookings" className="owner-side-link"><CalendarCheck size={17}/>Booking requests{pendingBookingsCount>0?` (${pendingBookingsCount})`:''}</a><a href="#enquiries" className="owner-side-link"><Mail size={17}/>Tenant enquiries</a><a href="#messages" className="owner-side-link"><MessageSquare size={17}/>Messages{unreadOwnerMessages>0?` (${unreadOwnerMessages})`:''}</a><button type="button" className="btn btn-primary full" onClick={openListingModal}><Plus size={17}/>Add new PG</button></aside>
    <div className="owner-page"><div className="owner-title"><div><h1>Owner Dashboard</h1><p className="section-subtitle">Manage your Bangalore PG properties, bed availability, bookings, enquiries, and messages.</p></div><button type="button" className="btn btn-primary" onClick={openListingModal}><Plus size={17}/>Add new PG listing</button></div>
      <div className="stats-grid"><Stat label="Active listings" value={String(activeListingsCount)} hint={pendingOrDraftCount>0?`${totalListingsCount} total (${pendingOrDraftCount} pending/draft)`:'Sample listings'} icon="apartment"/><Stat label="Available beds" value={String(totalAvailableBeds)} hint="Across demo & host listings" icon="bed"/><Stat label="New enquiries" value={String(enquiries.filter(enquiry=>!enquiry.contacted&&enquiry.status!=='Contacted').length + pendingBookingsCount)} hint={`${pendingBookingsCount} pending bookings`} icon="chat_bubble"/><Stat label="Monthly views" value="1,420" hint="Sample count" icon="visibility"/></div>
      <section className="owner-section" id="listings"><div className="section-heading"><h2>My PG listings</h2><button type="button" className="text-link" onClick={openListingModal}>＋ Add new PG</button></div><div className="owner-list">{SAMPLE_OWNER_PROPERTIES.map((property,index)=>{const beds=getSamplePropertyBeds(property.id, property.beds);return <OwnerListing key={property.id} property={property} beds={beds} index={index} currency={currency} onEditBeds={()=>openBedModal({kind:'sample',property,beds})} onPreview={()=>navigate(`/pg/${property.id}`)}/>})}{hostProperties.map((property)=>{const coverPhoto=property.photos[property.coverIndex]||property.photos[0];const bedsLeft=property.rooms.reduce((sum,r)=>sum+(Number(r.availableBeds)||0),0);const firstRent=Number(property.rooms[0]?.rent)||0;const warnings=property.duplicateWarnings??[];return <div className="owner-listing-wrap" key={property.id}><div className="owner-listing"><div className="owner-thumb">{coverPhoto?<img src={coverPhoto} alt={`${property.name} accommodation`}/>:<House/>}</div><div className="owner-listing-info"><h3>{property.name}</h3><p>{property.locality} · {formatMoney(firstRent, currency)}/month · {bedsLeft} beds left</p></div><span className={`status ${property.status==='Active'?'status-active':'status-pending'}`}>{property.status}</span><div className="owner-listing-actions"><button type="button" className="small-action" onClick={()=>openBedModal({kind:'host',property,beds:bedsLeft})}>Edit beds</button><button type="button" className="small-action" onClick={()=>navigate(`/pg/${property.id}`)}>Preview</button><button type="button" className="small-action" onClick={()=>removeHostListing(property)}>Delete</button></div></div>{warnings.length>0&&<details className="owner-alert-strip"><summary><ShieldAlert size={14} aria-hidden="true"/> Review alert ({warnings.length}) — Automated demo check</summary><ul>{warnings.map((warning,wIdx)=><li key={`${warning.code}-${wIdx}`}><strong>{warning.title}:</strong> {warning.detail}</li>)}</ul></details>}</div>})}{listings.map((property,index)=><div className="owner-listing" key={`${property.name}-${index}`}><div className="owner-thumb"><House/></div><div className="owner-listing-info"><h3>{property.name}</h3><p>{property.locality} · {property.room} · {formatMoney(Number(property.rent)||0, currency)}/month</p></div><span className={`status status-pending`}>Demo draft</span><div className="owner-listing-actions"><button type="button" className="small-action" onClick={()=>removeListing(index)}>Delete</button></div></div>)}</div></section>
      <section className="owner-section" id="bookings"><div className="section-heading"><h2>Booking requests ({bookings.length})</h2><small className="muted">Confirming decrements 1 available bed</small></div>{bookings.length?<div className="owner-booking-list">{bookings.map((booking)=>{const badgeClass=booking.status==='Confirmed'?'status status-active':(booking.status==='Declined'||booking.status==='Cancelled')?'status status-cancelled':'status status-pending';return <div className="owner-booking-row" key={booking.id}><div><strong>{resolvePropertyName(booking.propertyId)}</strong><p className="muted">{booking.tenantName} · {booking.phone} · {booking.room} · Move-in {booking.moveInDate} · {formatMoney(booking.rentINR, currency)}/mo</p>{booking.note&&<p className="owner-booking-note">Note: {booking.note}</p>}</div><div className="owner-booking-actions"><span className={badgeClass}>{booking.status}</span>{booking.status==='Pending'&&<><button type="button" className="small-action owner-confirm-btn" onClick={()=>setBookingState(booking.id,'Confirmed')}>Confirm</button><button type="button" className="small-action owner-decline-btn" onClick={()=>setBookingState(booking.id,'Declined')}>Decline</button></>}</div></div>})}</div>:<div className="empty-enquiries"><span><CalendarCheck size={18} aria-hidden="true"/></span><div><strong>No booking requests yet</strong><p>Room reservations submitted from PG details will appear here.</p></div></div>}</section>
      <section className="owner-section" id="enquiries"><div className="section-heading"><h2>Recent visit enquiries</h2></div>{enquiries.length?<div className="enquiry-table"><div className="enquiry-row enquiry-header"><span>Property</span><span>Phone</span><span>Room</span><span>Received</span><span>Status</span></div>{enquiries.map((enquiry,index)=>{const isContacted=Boolean(enquiry.contacted||enquiry.status==='Contacted');return <div className="enquiry-row" key={`${enquiry.createdAt}-${index}`}><span data-label="Property">{resolvePropertyName(enquiry.propertyId)}</span><span data-label="Phone">{enquiry.phone}</span><span data-label="Room">{enquiry.room}</span><span data-label="Received">{new Date(enquiry.createdAt).toLocaleDateString()}</span><span data-label="Status"><button type="button" className={`status ${isContacted?'status-contacted':'status-pending'}`} disabled={isContacted} onClick={()=>contact(index)}>{isContacted?'Contacted':'Mark contacted'}</button></span></div>})}</div>:<div className="empty-enquiries"><span>✉</span><div><strong>No enquiries yet</strong><p>Visit requests submitted from PG details will appear here.</p></div></div>}</section>
      <section className="owner-section" id="messages"><div className="section-heading"><h2>Tenant messages</h2></div><MessagesInbox mode="owner" notify={notify}/></section>
      <p className="fine-print">Dashboard listings, bookings, enquiries, and messages are demo data stored in this browser.</p>
    </div></main><Footer/>{modal&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)closeListingModal()}}><section className="listing-modal" role="dialog" aria-modal="true" aria-labelledby="add-pg-title"><div className="modal-heading"><div><p className="eyebrow">NEW PROPERTY</p><h2 id="add-pg-title">Add new PG listing</h2></div><button type="button" aria-label="Close" onClick={closeListingModal}><X/></button></div><form onSubmit={addListing} noValidate><label>PG name<input name="name" required placeholder="e.g. Garden View Stay"/></label><label>Bangalore locality<select name="locality" required><option value="">Choose a locality</option>{KNOWN_AREAS.map(area=><option key={area}>{area}</option>)}</select></label><label>Room sharing<select name="room"><option>Single Sharing</option><option>Double Sharing</option><option>Triple Sharing</option></select></label><label>Monthly rent (₹)<input name="rent" type="number" min="1" required placeholder="12000"/></label>{modalError&&<p className="form-error" role="alert">{modalError}</p>}<div className="modal-actions"><button className="btn btn-outline" type="button" onClick={closeListingModal}>Cancel</button><button type="submit" className="btn btn-primary">Save demo listing</button></div></form></section></div>}{bedTarget&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)closeBedModal()}}><section className="listing-modal" role="dialog" aria-modal="true" aria-labelledby="edit-beds-title"><div className="modal-heading"><div><p className="eyebrow">AVAILABILITY</p><h2 id="edit-beds-title">Update available beds</h2></div><button type="button" aria-label="Close" onClick={closeBedModal}><X/></button></div><form onSubmit={saveBedsUpdate} noValidate><label>Available beds for {bedTarget.property.name}<input type="number" min="0" step="1" value={bedInput} onChange={e=>setBedInput(e.target.value)} autoFocus required/></label>{bedError&&<p className="form-error" role="alert">{bedError}</p>}<div className="modal-actions"><button className="btn btn-outline" type="button" onClick={closeBedModal}>Cancel</button><button type="submit" className="btn btn-primary">Save beds</button></div></form></section></div>}</>
}
function Stat({label,value,hint,icon}:{label:string;value:string;hint:string;icon:string}){const Icon=icon==='apartment'?Building2:icon==='bed'?BedDouble:icon==='chat_bubble'?MessageSquare:Eye;return <div className="stat-card"><div><span>{label}</span><Icon className={`stat-icon stat-icon-${icon}`} size={17} strokeWidth={1.8} aria-hidden="true"/></div><strong>{value}</strong><small>{hint}</small></div>}
function OwnerListing({property,beds,index,currency,onEditBeds,onPreview}:{property:Property;beds:number;index:number;currency:CurrencyCode;onEditBeds:()=>void;onPreview:()=>void}){return <div className="owner-listing"><div className="owner-thumb"><Photo property={property}/></div><div className="owner-listing-info"><h3>{property.name}</h3><p>{property.locality} · {formatMoney(property.rent, currency)}/month · {beds} beds left</p></div><span className={`status ${index===1?'status-pending':'status-active'}`}>{index===1?'Pending sample':'Active demo'}</span><div className="owner-listing-actions"><button type="button" className="small-action" onClick={onEditBeds}>Edit beds</button><button type="button" className="small-action" onClick={onPreview}>Preview</button></div></div>}

export default App
