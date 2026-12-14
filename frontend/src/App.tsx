import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Banknote, BedDouble, Building2, Calendar, Check, ChevronDown, CircleHelp, CircleUserRound, Eye, Heart, House, LayoutDashboard, Mail, MapPin, MessageSquare, Plus, Search, Share2, ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { Footer, Header } from './components/SiteShell'
import BecomeHostPage from './host/BecomeHostPage'
import HostOnboardingPage from './host/HostOnboardingPage'
import { formatINR, getProperty, getSavedIds, properties, saveIds, type Property } from './data'
import { getEnquiries, getOwnerListings, loginUser, registerUser, removeOwnerListing, saveOwnerListing, submitEnquiry, updateEnquiry } from './services'
import './App.css'
import './reference.css'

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
  const toggleSaved = (id: string) => setSaved((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    saveIds(next); return next
  })
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2800) }
  return <BrowserRouter>
    <ScrollManager />
    <Routes>
      <Route path="/" element={<Home saved={saved} onSave={toggleSaved} />} />
      <Route path="/explore" element={<Explore saved={saved} onSave={toggleSaved} />} />
      <Route path="/pg/:id" element={<Details saved={saved} onSave={toggleSaved} notify={notify} />} />
      <Route path="/account/saved" element={<Wishlist saved={saved} onSave={toggleSaved} />} />
      <Route path="/auth/:mode" element={<Auth notify={notify} />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/become-a-host" element={<BecomeHostPage />} />
      <Route path="/host/onboarding" element={<HostOnboardingPage notify={notify} />} />
      <Route path="/host/dashboard" element={<Owner notify={notify} />} />
      <Route path="/owner/*" element={<Owner notify={notify} />} />
    </Routes>
    {toast && <div className="toast" role="status"><Check size={17}/>{toast}</div>}
  </BrowserRouter>
}

function Symbol({name}:{name:string}){return <span className="material-symbols-outlined" aria-hidden="true">{name}</span>}

function Photo({ property, className = '' }: {property: Property; className?: string}) { return <img className={className} src={property.image} alt={`${property.name} accommodation`} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden' }} /> }

function SaveButton({ active, onClick }: {active: boolean; onClick: () => void}) { return <button type="button" className={`save-btn ${active ? 'active' : ''}`} aria-label={active ? 'Remove from wishlist' : 'Save to wishlist'} onClick={(event) => {event.preventDefault(); event.stopPropagation(); onClick()}}><Heart size={19} fill={active ? 'currentColor' : 'none'}/></button> }

function PropertyCard({ property, saved, onSave, compact = false }: {property: Property; saved: boolean; onSave: () => void; compact?: boolean}) {
  return <article className={`property-card ${compact ? 'compact' : ''}`}><Link className="card-photo" to={`/pg/${property.id}`}><Photo property={property}/></Link><SaveButton active={saved} onClick={onSave}/><Link to={`/pg/${property.id}`} className="card-copy"><div className="card-title-row"><h3>{property.name}</h3><span className="availability">{property.availability}</span></div><p className="muted"><MapPin size={14}/><span>{property.locality} · {property.distance} km to {property.nearby}</span></p><p className="muted"><BedDouble size={14}/><span>{property.room} · {property.gender}</span></p><p className="amenity-line">{property.amenities.slice(0,3).join(' · ')}</p><p className="price"><strong>{formatINR(property.rent)}</strong><span>/ month</span></p></Link></article>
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
          <input placeholder="College, company, or area in Bangalore" value={area} onChange={(e) => setArea(e.target.value)} list="areas"/>
          <datalist id="areas">{KNOWN_AREAS.map((x) => <option key={x}/>)}</datalist>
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
  const [prevProps, setPrevProps] = useState({ initialArea, initialQuery })
  if (prevProps.initialArea !== initialArea || prevProps.initialQuery !== initialQuery) {
    setPrevProps({ initialArea, initialQuery })
    setArea(initialArea)
    setQuery(initialQuery)
  }
  return <form className="explore-search" onSubmit={event=>{event.preventDefault();onSearch(area,query)}}>
    <div className="explore-search-input-row">
      <Symbol name="search"/>
      <input aria-label="Search by college, company, or PG name" type="search" placeholder="College, company, or PG..." value={query} onChange={event=>setQuery(event.target.value)}/>
    </div>
    <span className="search-divider"/>
    <div className="explore-search-actions">
      <select aria-label="Select Bangalore area" value={area} onChange={event=>setArea(event.target.value)}>
        <option value="">All areas</option>
        {KNOWN_AREAS.map(item=><option key={item}>{item}</option>)}
      </select>
      <button type="submit" className="btn btn-primary">Search</button>
    </div>
  </form>
}

function Home({ saved, onSave }: {saved:string[]; onSave:(id:string)=>void}) {
  const categories = [['All PGs','/explore'],['Single Sharing','/explore?room=Single%20Sharing'],['Double Sharing','/explore?room=Double%20Sharing'],['Triple Sharing','/explore?room=Triple%20Sharing'],['Girls PG','/explore?gender=Girls%20PG'],['Boys PG','/explore?gender=Boys%20PG'],['Co-living','/explore?gender=Unisex%20PG']]
  const areas = ['Whitefield','Koramangala','Marathahalli','Electronic City','HSR Layout','Indiranagar','Bellandur','Manyata Tech Park']
  const mapProperties = [properties[2],properties[0],properties[1],properties[3],properties[5]]
  const categoryIcons = ['apps','single_bed','king_bed','groups','female','male','apartment']
  return <><Header/><main>
    <section className="home-search-section"><div className="search-container"><SearchForm/></div></section>
    <section className="home-category-section"><div className="home-categories">{categories.map(([name,url],i)=><Link key={name} to={url} className={`home-category ${i===0?'selected':''}`}><Symbol name={categoryIcons[i]}/><small>{name}</small></Link>)}</div></section>
    <section className="hero-section"><div className="hero-inner"><div className="hero-label"><span className="dot"/> BANGALORE · PG & COLIVING</div><h1>Find a place that<br className="hero-break"/> feels like yours.</h1><p className="hero-lede">Discover thoughtfully selected PG accommodations near your college, workplace and the life you're building.</p><div className="hero-buttons"><a href="#featured-pgs" className="btn btn-primary">Explore featured PGs <ArrowRight size={17}/></a><Link className="btn btn-outline" to="/explore">View all Bangalore stays</Link></div><div className="hero-stats"><div><strong>6</strong><small>Sample listings</small></div><div><strong>8 areas</strong><small>Across Bangalore</small></div><div><strong>₹0</strong><small>Brokerage fee</small></div></div></div><div className="hero-photo-wrap"><div className="hero-image"><Photo property={properties[0]}/></div><div className="hero-inset"><img src={properties[2].image} alt="Study nook in a Bangalore PG"/></div><p className="hero-caption"><MapPin size={15}/> Koramangala & Indiranagar · Sample stays</p></div></section>
    <section className="home-locations"><div className="home-section-inner"><div className="compact-heading"><h2>Popular Bangalore locations</h2><Link to="/explore">View all</Link></div><div className="location-chips">{areas.map(area=><Link to={`/explore?locality=${encodeURIComponent(area)}`} key={area}>{area}</Link>)}</div></div></section>
    <section className="content-section featured-section" id="featured-pgs"><div className="section-heading"><h2>Featured PG accommodations</h2><Link className="text-link" to="/explore">View all <ArrowRight size={16}/></Link></div><div className="property-grid">{properties.slice(0,4).map(p=><PropertyCard key={p.id} property={p} saved={saved.includes(p.id)} onSave={()=>onSave(p.id)}/>)}</div></section>
    <section className="content-section map-promo"><div><h2>Explore Bangalore on the map</h2><p className="section-subtitle">Compare monthly rents across tech corridors, metro stations, and college campuses before scheduling a visit.</p><Link className="btn btn-dark" to="/explore?view=map"><Symbol name="map"/> Open interactive map</Link></div><div className="price-map-panel"><div className="price-map-grid">{mapProperties.map(property=><Link to={`/pg/${property.id}`} className={property.id===properties[0].id?'price-pin active':'price-pin'} key={property.id}>{formatINR(property.rent)} · {property.locality}</Link>)}</div></div></section>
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
function MapPins(){return <><span className="map-road road-one"/><span className="map-road road-two"/><span className="map-road road-three"/>{[['20%','30%','₹8,500'],['53%','50%','₹13,500'],['75%','26%','₹14,800'],['68%','76%','₹15,200'],['30%','70%','₹7,800']].map(([x,y,label])=><span key={label} className="map-pin" style={{left:x,top:y}}>{label}</span>)}</>}

function Explore({saved,onSave}:{saved:string[];onSave:(id:string)=>void}) {
  const location = useLocation(); const params = new URLSearchParams(location.search)
  const [area,setArea]=useState(params.get('locality')||''); const [query,setQuery]=useState(params.get('q')||''); const [room,setRoom]=useState(params.get('room')||''); const [gender,setGender]=useState(params.get('gender')||''); const [moveIn,setMoveIn]=useState(params.get('moveIn')||''); const [minRent,setMinRent]=useState(''); const [maxRent,setMaxRent]=useState(''); const [maxDistance,setMaxDistance]=useState(''); const [food,setFood]=useState(false); const [availableNow,setAvailableNow]=useState(false); const [amenities,setAmenities]=useState<string[]>([]); const [sort,setSort]=useState('Relevance'); const [view,setView]=useState(params.get('view')==='map'?'Map':'Grid'); const [filtersOpen,setFiltersOpen]=useState(false)
  const [prevSearch, setPrevSearch] = useState(location.search)

  if (prevSearch !== location.search) {
    setPrevSearch(location.search)
    const nextParams = new URLSearchParams(location.search)
    setArea(nextParams.get('locality') || '')
    setQuery(nextParams.get('q') || '')
    setRoom(nextParams.get('room') || '')
    setGender(nextParams.get('gender') || '')
    setMoveIn(nextParams.get('moveIn') || '')
    if (nextParams.get('view') === 'map') setView('Map')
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

  const filtered=useMemo(()=>{const result=properties.filter(p=>(!area||p.locality.toLowerCase().includes(area.toLowerCase()))&&(!query||`${p.name} ${p.locality} ${p.nearby}`.toLowerCase().includes(query.toLowerCase()))&&(!room||p.room===room)&&(!gender||p.gender===gender)&&(!minRent||p.rent>=Number(minRent))&&(!maxRent||p.rent<=Number(maxRent))&&(!maxDistance||p.distance<=Number(maxDistance))&&(!food||p.food)&&(!availableNow||p.availability==='Available')&&amenities.every(amenity=>p.amenities.includes(amenity))); if(sort==='Rent: Low to High') result.sort((a,b)=>a.rent-b.rent); if(sort==='Rent: High to Low') result.sort((a,b)=>b.rent-a.rent); if(sort==='Distance: Nearest') result.sort((a,b)=>a.distance-b.distance);return result},[area,query,room,gender,minRent,maxRent,maxDistance,food,availableNow,amenities,sort])
  const toggleAmenity=(amenity:string)=>setAmenities(current=>current.includes(amenity)?current.filter(item=>item!==amenity):[...current,amenity])
  const clear=()=>{setArea('');setQuery('');setRoom('');setGender('');setMoveIn('');setMinRent('');setMaxRent('');setMaxDistance('');setFood(false);setAvailableNow(false);setAmenities([])}

  const activeChips: { key: string; label: string; remove: () => void }[] = []
  if (area) activeChips.push({ key: 'area', label: `Area: ${area}`, remove: () => setArea('') })
  if (query) activeChips.push({ key: 'query', label: `Search: ${query}`, remove: () => setQuery('') })
  if (moveIn) activeChips.push({ key: 'moveIn', label: `Move-in: ${moveIn}`, remove: () => setMoveIn('') })
  if (room) activeChips.push({ key: 'room', label: room, remove: () => setRoom('') })
  if (gender) activeChips.push({ key: 'gender', label: gender, remove: () => setGender('') })
  if (minRent) activeChips.push({ key: 'minRent', label: `Min ${formatINR(Number(minRent))}`, remove: () => setMinRent('') })
  if (maxRent) activeChips.push({ key: 'maxRent', label: `Max ${formatINR(Number(maxRent))}`, remove: () => setMaxRent('') })
  if (maxDistance) activeChips.push({ key: 'maxDist', label: `Within ${maxDistance} km`, remove: () => setMaxDistance('') })
  if (food) activeChips.push({ key: 'food', label: 'Meals included', remove: () => setFood(false) })
  if (availableNow) activeChips.push({ key: 'avail', label: 'Available now', remove: () => setAvailableNow(false) })
  amenities.forEach((item) => activeChips.push({ key: `am-${item}`, label: item, remove: () => toggleAmenity(item) }))

  return <><Header/><section className="explore-top"><div className="explore-top-inner"><div><h1>Explore PGs in Bangalore</h1><p>Compare listings near colleges, metro stations, and tech parks.</p></div><ExploreSearchForm initialArea={area} initialQuery={query} onSearch={(nextArea,nextQuery)=>{setArea(nextArea);setQuery(nextQuery)}}/></div></section><main className="explore-page"><div className="explore-toolbar"><span><strong>{filtered.length}</strong> listings {area&&`in ${area}`}</span><div className="toolbar-controls"><button type="button" className="btn btn-outline mobile-filter" onClick={()=>setFiltersOpen(true)}><SlidersHorizontal size={16}/> Filters{activeChips.length>0?` (${activeChips.length})`:''}</button><label className="sort-select"><span className="sort-label">Sort by </span><select value={sort} onChange={e=>setSort(e.target.value)}><option>Relevance</option><option>Rent: Low to High</option><option>Rent: High to Low</option><option>Distance: Nearest</option></select></label><div className="view-toggle"><button type="button" onClick={()=>setView('Grid')} className={view==='Grid'?'selected':''}>Grid</button><button type="button" onClick={()=>setView('Map')} className={view==='Map'?'selected':''}>Map</button></div></div></div>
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
          <FilterGroup title="Locality"><select value={area} onChange={e=>setArea(e.target.value)}><option value="">All areas</option>{KNOWN_AREAS.map(x=><option key={x}>{x}</option>)}</select></FilterGroup>
          <FilterGroup title="Monthly budget (₹)"><div className="range-inputs"><input type="number" min="0" placeholder="Min" value={minRent} onChange={e=>setMinRent(e.target.value)}/><input type="number" min="0" placeholder="Max" value={maxRent} onChange={e=>setMaxRent(e.target.value)}/></div></FilterGroup>
          <FilterGroup title="Room sharing">{['Single Sharing','Double Sharing','Triple Sharing','Private Room'].map(type=><label className="check-row" key={type}><input type="checkbox" checked={room===type} onChange={()=>setRoom(room===type?'':type)}/>{type}</label>)}</FilterGroup>
          <FilterGroup title="Gender policy"><select value={gender} onChange={e=>setGender(e.target.value)}><option value="">Any preference</option>{['Girls PG','Boys PG','Unisex PG'].map(x=><option key={x}>{x}</option>)}</select></FilterGroup>
          <FilterGroup title="Distance & essentials"><select value={maxDistance} onChange={e=>setMaxDistance(e.target.value)}><option value="">Any distance</option><option value="0.6">Within 600 m</option><option value="1">Within 1 km</option></select><label className="check-row"><input type="checkbox" checked={food} onChange={e=>setFood(e.target.checked)}/> Food / meals included</label><label className="check-row"><input type="checkbox" checked={availableNow} onChange={e=>setAvailableNow(e.target.checked)}/> Available now only</label></FilterGroup>
          <FilterGroup title="Amenities">{['Wi-Fi','AC','Laundry','Housekeeping'].map(item=><label className="check-row" key={item}><input type="checkbox" checked={amenities.includes(item)} onChange={()=>toggleAmenity(item)}/>{item}</label>)}</FilterGroup>
          <p className="filter-disclaimer">Filters apply to the sample listings shown here.</p>
        </div>
        <div className="mobile-filter-action">
          <button type="button" className="btn btn-outline" onClick={clear}>Clear all</button>
          <button type="button" className="btn btn-primary" onClick={()=>setFiltersOpen(false)}>Show {filtered.length} stays</button>
        </div>
      </aside>
      <div className={`results-content ${view==='Map'?'map-view':''}`}>{view==='Map'&&<div className="results-map"><MapPins/><span className="map-label">Bangalore Map</span></div>}<div className="property-grid explore-grid">{filtered.map(p=><PropertyCard key={p.id} property={p} saved={saved.includes(p.id)} onSave={()=>onSave(p.id)}/>)}</div>{filtered.length===0&&<div className="empty-state"><Search size={28}/><h2>No PGs match your filters</h2><p>Try broadening your search or clearing some filters.</p><button type="button" className="btn btn-outline" onClick={clear}>Clear all filters</button></div>}</div>
    </div>
  </main><Footer/></>
}
function FilterGroup({title,children}:{title:string;children:ReactNode}){return <section className="filter-group"><h3>{title}</h3>{children}</section>}

function Details({saved,onSave,notify}:{saved:string[];onSave:(id:string)=>void;notify:(s:string)=>void}){
  const {id}=useParams(); const property=getProperty(id); const [room,setRoom]=useState(property.room); const [moveIn,setMoveIn]=useState('Immediate'); const [phone,setPhone]=useState(''); const [gallery,setGallery]=useState(0)
  const [prevPropertyId, setPrevPropertyId] = useState(property.id)
  const touchStartX = useRef<number | null>(null)
  const visitCardRef = useRef<HTMLElement>(null)

  if (prevPropertyId !== property.id) {
    setPrevPropertyId(property.id)
    setRoom(property.room)
    setGallery(0)
  }

  const submit=(event:FormEvent)=>{event.preventDefault(); if(phone.replace(/\D/g,'').length<10){notify('Enter a valid 10-digit phone number.');return} submitEnquiry({propertyId:property.id,phone,room,moveIn});setPhone('');notify('Visit request saved in this demo.')}

  const nextSlide = () => setGallery((g) => (g + 1) % property.images.length)
  const prevSlide = () => setGallery((g) => (g + property.images.length - 1) % property.images.length)
  const scrollToVisit = () => {
    visitCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const input = visitCardRef.current?.querySelector('input')
    if (input) window.setTimeout(() => input.focus({ preventScroll: true }), 420)
  }

  return <><Header/><main className="details-page">
    <div className="detail-breadcrumb"><Link to="/explore"><ArrowLeft size={16}/> Back to Explore PGs</Link><button type="button" onClick={()=>{navigator.clipboard?.writeText(location.href);notify('Link copied to clipboard.')}}><Share2 size={16}/> Share</button></div>
    <div className="detail-heading"><div><h1>{property.name}</h1><p className="section-subtitle">Managed coliving near {property.locality}</p></div><SaveButton active={saved.includes(property.id)} onClick={()=>onSave(property.id)}/></div>
    <div
      className="gallery"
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
      <img src={property.images[gallery]} alt={`${property.name} room view`} onError={e=>e.currentTarget.style.visibility='hidden'}/>
      <div className="gallery-side">{property.images.slice(1).map((img,i)=><img key={img} src={img} alt={`${property.name} view ${i+2}`} onClick={()=>setGallery(i+1)} onError={e=>e.currentTarget.style.visibility='hidden'}/>)}</div>
      <div className="gallery-controls">
        <button type="button" onClick={prevSlide} aria-label="Previous photo"><ArrowLeft size={14}/></button>
        <span>{gallery+1} / {property.images.length}</span>
        <button type="button" onClick={nextSlide} aria-label="Next photo"><ArrowRight size={14}/></button>
      </div>
      <div className="gallery-dots" aria-hidden="true">
        {property.images.map((img, i) => (
          <button type="button" key={img} className={i === gallery ? 'active' : ''} onClick={() => setGallery(i)}/>
        ))}
      </div>
    </div>
    <div className="details-columns">
      <div className="details-main">
        <section className="detail-section"><div className="host-summary"><div className="host-avatar"><CircleUserRound size={22}/></div><div><h2>About this stay</h2><p className="muted">Property contact details are not included in the design preview</p></div></div><p className="detail-description">{property.description} Listing information is sample content for this preview.</p></section>
        <section className="detail-section"><h2>Room sharing options</h2><div className="room-options">{['Single Sharing','Double Sharing','Triple Sharing'].map((type,i)=><button type="button" key={type} className={`room-option ${room===type?'selected':''}`} onClick={()=>setRoom(type)}><span>{type}</span><strong>{formatINR([property.rent,Math.round(property.rent*.72),Math.round(property.rent*.55)][i])}<small> /mo</small></strong><small>{formatINR([property.deposit,Math.round(property.deposit*.72),Math.round(property.deposit*.55)][i])} deposit</small></button>)}</div></section>
        <section className="detail-section"><h2>Included amenities</h2><div className="amenity-grid">{[...property.amenities,'Meals available','Common lounge'].map(x=><span key={x}><Check size={16}/>{x}</span>)}</div></section>
        <section className="detail-section"><h2>House rules & terms</h2><div className="rules-list"><p><Check/> Move-in date: flexible options available</p><p><Check/> Security deposit shown for each room type</p><p><CircleHelp/> Contact the property before making plans</p></div></section>
        <section className="detail-section"><h2>{property.locality} neighbourhood</h2><div className="detail-map"><MapPins/><span className="map-label">{property.locality} · Sample location</span></div></section>
      </div>
      <aside className="visit-card" id="visit-form" ref={visitCardRef}>
        <div className="visit-price"><strong>{formatINR(property.rent)}</strong> / month</div>
        <p className="availability"><span className="dot"/>{property.beds} beds left · Sample availability</p>
        <form onSubmit={submit}>
          <label>Room type<select value={room} onChange={e=>setRoom(e.target.value)}><option>Single Sharing</option><option>Double Sharing</option><option>Triple Sharing</option><option>Private Room</option></select></label>
          <label>Move-in date<select value={moveIn} onChange={e=>setMoveIn(e.target.value)}><option>Immediate</option><option>Next month</option><option>Within 60 days</option></select></label>
          <label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="10-digit mobile number" inputMode="numeric" maxLength={14}/></label>
          <button type="submit" className="btn btn-primary full">Request visit</button>
        </form>
        <p className="fine-print">This demo stores your request in this browser only.</p>
      </aside>
    </div>
  </main>
  <div className="mobile-sticky-visit">
    <div>
      <strong>{formatINR(property.rent)}<small> / mo</small></strong>
      <span>{property.beds} beds left · {room}</span>
    </div>
    <button type="button" className="btn btn-primary" onClick={scrollToVisit}>Request visit</button>
  </div>
  <Footer/></>
}

function Wishlist({saved,onSave}:{saved:string[];onSave:(id:string)=>void}){const list=properties.filter(p=>saved.includes(p.id));return <><Header/><main className="saved-page"><div className="page-heading"><h1>Saved PGs</h1></div>{list.length?<div className="property-grid">{list.map(p=><PropertyCard key={p.id} property={p} saved onSave={()=>onSave(p.id)}/>)}</div>:<div className="empty-state saved-empty"><span className="empty-heart"><Heart/></span><h2>No saved PGs yet</h2><p>Save a place you like and it will show up here.</p><Link className="btn btn-outline" to="/explore">Browse more PGs <ArrowRight size={16}/></Link></div>}</main><Footer/></>}

function Auth({notify}:{notify:(s:string)=>void}){
  const {mode}=useParams();
  const initial=mode==='register'?'signup':mode==='forgot'?'forgot':'login';
  const [tab,setTab]=useState(initial);
  const [role,setRole]=useState('Tenant');
  const [showPass,setShowPass]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [prevMode, setPrevMode] = useState(mode)
  if (prevMode !== mode) {
    setPrevMode(mode)
    setTab(mode === 'register' ? 'signup' : mode === 'forgot' ? 'forgot' : 'login')
    setError('')
  }

  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();
    setError('');
    const form=new FormData(e.currentTarget);
    const email=String(form.get('email') || '');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){setError('Enter a valid email address.');return}
    if(tab==='forgot'){
      notify('Password reset is not connected in this demo.')
      return
    }
    const password=String(form.get('password') || '');
    if(password.length<8){setError('Password must be at least 8 characters.');return}
    if(tab==='signup'&&String(form.get('name') || '').trim().length<2){setError('Enter your full name.');return}
    setLoading(true);
    window.setTimeout(()=>{setLoading(false);(tab==='signup'?registerUser:loginUser)(email,role);notify('Demo sign-in saved on this device.');},650)
  }

  return <><Header minimal/><main className="auth-page"><div className="auth-card"><div className="auth-form-wrap">
    <h1>{tab==='login'?'Welcome back to NearNest':tab==='signup'?'Create your account':'Reset your password'}</h1>
    {tab!=='forgot' && <div className="auth-tabs"><span className={`auth-tabs-indicator ${tab==='signup'?'signup':''}`} aria-hidden="true"/><button type="button" className={tab==='login'?'selected':''} aria-pressed={tab==='login'} onClick={()=>{setTab('login');setError('')}}>Login</button><button type="button" className={tab==='signup'?'selected':''} aria-pressed={tab==='signup'} onClick={()=>{setTab('signup');setError('')}}>Sign up</button></div>}
    <form onSubmit={submit} noValidate>
      {tab==='signup'&&<label>Full name<input name="name" placeholder="Your full name" autoComplete="name" required/></label>}
      <label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>
      {tab!=='forgot'&&<label>Password<span className="password-control"><input name="password" type={showPass?'text':'password'} placeholder="At least 8 characters" autoComplete={tab==='login'?'current-password':'new-password'} required/><button type="button" onClick={()=>setShowPass(!showPass)}>{showPass?'Hide':'Show'}</button></span></label>}
      {tab==='login'&&<a className="forgot-link" href="#reset" onClick={e=>{e.preventDefault();setTab('forgot');setError('')}}>Forgot password?</a>}
      {tab!=='forgot'&&<div className="role-picker"><span>I am joining as</span>{['Tenant','PG Owner'].map(x=><button type="button" key={x} className={role===x?'active':''} onClick={()=>setRole(x)}>{x}</button>)}</div>}
      {error&&<p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary full" disabled={loading}>{loading?'Please wait…':tab==='login'?'Sign in to NearNest':tab==='signup'?'Create account':'Send reset link'}</button>
      {tab==='forgot'&&<button type="button" className="btn btn-outline full" onClick={()=>{setTab('login');setError('')}}>Back to login</button>}
    </form>
    {tab!=='forgot'&&<><div className="auth-divider"><span>or</span></div><button type="button" className="btn btn-outline full" onClick={()=>notify('Google sign-in is not connected in this demo.')}><span className="google-g">G</span>Continue with Google</button></>}
    <p className="auth-disclaimer">Demo authentication only. No account is created on a server.</p>
  </div></div></main><Footer/></>
}

function Owner({notify}:{notify:(s:string)=>void}) {
  const [modal,setModal]=useState(false)
  const [listings,setListings]=useState(getOwnerListings)
  const [enquiries,setEnquiries]=useState(getEnquiries)
  const addListing=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget).entries()) as {name:string;locality:string;room:string;rent:string};setListings(saveOwnerListing(data));setModal(false);notify('Sample listing saved in this browser.')}
  const removeListing=(index:number)=>setListings(removeOwnerListing(index))
  const contact=(index:number)=>{setEnquiries(updateEnquiry(index,{contacted:true}));notify('Enquiry marked as contacted in this demo.')}
  return <><Header host/><main className="owner-layout">
    <aside className="owner-sidebar" aria-label="Dashboard navigation"><Link to="/owner" className="owner-side-link active"><LayoutDashboard size={17}/>Overview</Link><a href="#listings" className="owner-side-link"><Building2 size={17}/>My PG listings</a><a href="#enquiries" className="owner-side-link"><Mail size={17}/>Tenant enquiries</a><button type="button" className="btn btn-primary full" onClick={()=>setModal(true)}><Plus size={17}/>Add new PG</button></aside>
    <div className="owner-page"><div className="owner-title"><div><h1>Owner Dashboard</h1><p className="section-subtitle">Manage your Bangalore PG properties, bed availability, and tenant visit requests.</p></div><button type="button" className="btn btn-primary" onClick={()=>setModal(true)}><Plus size={17}/>Add new PG listing</button></div>
      <div className="stats-grid"><Stat label="Active listings" value={String(3+listings.length)} hint="Sample listings" icon="apartment"/><Stat label="Available beds" value={String(9+listings.length)} hint="Across demo properties" icon="bed"/><Stat label="New enquiries" value={String(enquiries.filter(enquiry=>!enquiry.contacted).length)} hint="Saved on this device" icon="chat_bubble"/><Stat label="Monthly views" value="1,420" hint="Sample count" icon="visibility"/></div>
      <section className="owner-section" id="listings"><div className="section-heading"><h2>My PG listings</h2><button type="button" className="text-link" onClick={()=>setModal(true)}>＋ Add new PG</button></div><div className="owner-list">{properties.slice(1,2).concat(properties.slice(0,1),properties.slice(4,5)).map((property,index)=><OwnerListing key={property.id} property={property} index={index} onPreview={()=>window.location.assign(`/pg/${property.id}`)}/>)}{listings.map((property,index)=><div className="owner-listing" key={`${property.name}-${index}`}><div className="owner-thumb"><House/></div><div className="owner-listing-info"><h3>{property.name}</h3><p>{property.locality} · {property.room} · {formatINR(Number(property.rent)||0)}/month</p></div><span className="status status-pending">Demo draft</span><div className="owner-listing-actions"><button type="button" className="small-action" onClick={()=>removeListing(index)}>Delete</button></div></div>)}</div></section>
      <section className="owner-section" id="enquiries"><div className="section-heading"><h2>Recent visit & booking enquiries</h2></div>{enquiries.length?<div className="enquiry-table"><div className="enquiry-row enquiry-header"><span>Property</span><span>Phone</span><span>Room</span><span>Received</span><span>Status</span></div>{enquiries.map((enquiry,index)=><div className="enquiry-row" key={`${enquiry.createdAt}-${index}`}><span data-label="Property">{getProperty(enquiry.propertyId).name}</span><span data-label="Phone">{enquiry.phone}</span><span data-label="Room">{enquiry.room}</span><span data-label="Received">{new Date(enquiry.createdAt).toLocaleDateString()}</span><span data-label="Status"><button type="button" className="status status-contacted" onClick={()=>contact(index)}>{enquiry.contacted?'Contacted':'Mark contacted'}</button></span></div>)}</div>:<div className="empty-enquiries"><span>✉</span><div><strong>No enquiries yet</strong><p>Visit requests submitted from PG details will appear here.</p></div></div>}</section>
      <p className="fine-print">Dashboard listings and enquiries are demo data stored in this browser.</p>
    </div></main><Footer/>{modal&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setModal(false)}}><section className="listing-modal"><div className="modal-heading"><div><p className="eyebrow">NEW PROPERTY</p><h2>Add new PG listing</h2></div><button type="button" aria-label="Close" onClick={()=>setModal(false)}><X/></button></div><form onSubmit={addListing}><label>PG name<input name="name" required placeholder="e.g. Garden View Stay"/></label><label>Bangalore locality<select name="locality" required><option value="">Choose a locality</option>{KNOWN_AREAS.map(area=><option key={area}>{area}</option>)}</select></label><label>Room sharing<select name="room"><option>Single Sharing</option><option>Double Sharing</option><option>Triple Sharing</option></select></label><label>Monthly rent (₹)<input name="rent" type="number" min="1" required placeholder="12000"/></label><div className="modal-actions"><button className="btn btn-outline" type="button" onClick={()=>setModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Save demo listing</button></div></form></section></div>}</>
}
function Stat({label,value,hint,icon}:{label:string;value:string;hint:string;icon:string}){const Icon=icon==='apartment'?Building2:icon==='bed'?BedDouble:icon==='chat_bubble'?MessageSquare:Eye;return <div className="stat-card"><div><span>{label}</span><Icon className={`stat-icon stat-icon-${icon}`} size={17} strokeWidth={1.8} aria-hidden="true"/></div><strong>{value}</strong><small>{hint}</small></div>}
function OwnerListing({property,index,onPreview}:{property:Property;index:number;onPreview:()=>void}){const [beds,setBeds]=useState(()=>Number(localStorage.getItem(`nearnest:beds:${property.id}`)??property.beds));const edit=()=>{const value=window.prompt('Available beds',String(beds));if(value===null)return;const next=Number(value);if(Number.isInteger(next)&&next>=0){setBeds(next);localStorage.setItem(`nearnest:beds:${property.id}`,String(next))}};return <div className="owner-listing"><div className="owner-thumb"><Photo property={property}/></div><div className="owner-listing-info"><h3>{property.name}</h3><p>{property.locality} · {formatINR(property.rent)}/month · {beds} beds left</p></div><span className={`status ${index===1?'status-pending':'status-active'}`}>{index===1?'Pending sample':'Active demo'}</span><div className="owner-listing-actions"><button type="button" className="small-action" onClick={edit}>Edit beds</button><button type="button" className="small-action" onClick={onPreview}>Preview</button></div></div>}

export default App
