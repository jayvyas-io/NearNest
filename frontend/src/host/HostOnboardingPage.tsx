import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, ImagePlus, Plus, ShieldAlert, Trash2, Upload, X } from 'lucide-react'
import { Footer, Header } from '../components/SiteShell'
import { properties } from '../data'
import { getDemoUser, getHostProperties, readHostProfile, saveHostProfile, saveHostProperty, setDemoUser, type HostProperty, type HostRoom } from '../services'
import { checkDuplicateListingSync, checkDuplicatePhotos, samplePropertiesToRefs, type DuplicateWarning, type ExistingListingRef } from '../utils/duplicateCheck'
import './host.css'

const stages = ['Host information','Property information','Location','Rooms & pricing','Facilities','Photos','Review & submit']
const facilities = ['Wi-Fi','Food','AC','Laundry','CCTV','Parking','Housekeeping','Power backup','Gym','Refrigerator']
const roomTypes = ['Single Sharing','Double Sharing','Triple Sharing','Private Room']
const makeId = () => `room-${Math.random().toString(36).slice(2,10)}`

type HostForm = {
  fullName:string; email:string; mobile:string; password:string; name:string; propertyType:string; description:string; genderPreference:string; floors:string; totalRooms:string;
  address:string; country:string; state:string; city:string; locality:string; pinCode:string; landmark:string; rooms:HostRoom[]; amenities:string[]; photos:string[]; coverIndex:number;
}
const emptyForm = ():HostForm => ({fullName:'',email:'',mobile:'',password:'',name:'',propertyType:'PG / Hostel',description:'',genderPreference:'Unisex',floors:'',totalRooms:'',address:'',country:'India',state:'Karnataka',city:'Bangalore',locality:'',pinCode:'',landmark:'',rooms:[{id:makeId(),type:'Single Sharing',rent:'',deposit:'',totalBeds:'',availableBeds:'',expectedDate:''}],amenities:[],photos:[],coverIndex:0})
function loadDraft():HostForm { try { return {...emptyForm(),...(JSON.parse(localStorage.getItem('nearnest:host-onboarding:draft')||'{}') as Partial<HostForm>),password:''} } catch { return emptyForm() } }
function persistDraft(draft:HostForm){try{const {password:_,...safeDraft}=draft;localStorage.setItem('nearnest:host-onboarding:draft',JSON.stringify(safeDraft))}catch{/* Image data can exceed browser storage; fields remain usable for this session. */}}

export default function HostOnboardingPage({notify}:{notify:(message:string)=>void}) {
  const navigate=useNavigate();const [searchParams]=useSearchParams();const user=getDemoUser();const hostAccount=user?.role==='Host'||user?.role==='PG Owner';
  const [draft,setDraft]=useState<HostForm>(()=>{const value=loadDraft();const profile=readHostProfile();return {...value,...(profile?{fullName:profile.fullName,email:profile.email,mobile:profile.mobile}:{}),...(user?{email:user.email,fullName:user.fullName||value.fullName,mobile:user.mobile||value.mobile}:{})}})
  const [step,setStep]=useState(()=>{const raw=Number(localStorage.getItem('nearnest:host-onboarding:step')||'0');const saved=Number.isFinite(raw)?raw:0;return hostAccount?Math.max(1,Math.min(saved,6)):Math.max(0,Math.min(saved,6))})
  const [errors,setErrors]=useState<string[]>([])
  const [photoWarnings,setPhotoWarnings]=useState<DuplicateWarning[]>([])
  const existingAccount=Boolean(user)
  const upgrade=searchParams.get('upgrade')==='1'&&user?.role==='Tenant'
  const existingRefs = useMemo<ExistingListingRef[]>(() => {
    const sampleRefs = samplePropertiesToRefs(properties)
    const hostRefs = getHostProperties().map((item) => ({
      id: item.id,
      name: item.name,
      address: item.address,
      locality: item.locality,
      pinCode: item.pinCode,
      rents: item.rooms.map((r) => Number(r.rent) || 0).filter((n) => n > 0),
      photos: item.photos,
    }))
    return [...sampleRefs, ...hostRefs]
  }, [])
  const listingWarnings = useMemo(
    () => checkDuplicateListingSync(
      {
        name: draft.name,
        address: draft.address,
        locality: draft.locality,
        pinCode: draft.pinCode,
        rents: draft.rooms.map((room) => Number(room.rent) || 0).filter((n) => n > 0),
        photos: draft.photos,
      },
      existingRefs,
    ),
    [draft.name, draft.address, draft.locality, draft.pinCode, draft.rooms, draft.photos, existingRefs],
  )
  useEffect(() => {
    let cancelled = false
    if (draft.photos.length === 0) {
      return () => { cancelled = true }
    }
    checkDuplicatePhotos(draft.photos, existingRefs).then((result) => {
      if (!cancelled) setPhotoWarnings(result)
    }).catch(() => {
      if (!cancelled) setPhotoWarnings([])
    })
    return () => { cancelled = true }
  }, [draft.photos, existingRefs])
  const allWarnings = useMemo(
    () => [...listingWarnings, ...(draft.photos.length > 0 ? photoWarnings : [])],
    [listingWarnings, photoWarnings, draft.photos.length],
  )
  const stepWarnings = useMemo(() => {
    if (step === 1) return allWarnings.filter((w) => w.code === 'duplicate-name' || w.code === 'similar-name')
    if (step === 2) return allWarnings.filter((w) => w.code === 'duplicate-address')
    if (step === 3) return allWarnings.filter((w) => w.code === 'duplicate-rent-area' || w.code === 'rent-outlier')
    if (step === 5) return allWarnings.filter((w) => w.code === 'duplicate-photo' || w.code === 'similar-photo')
    if (step === 6) return allWarnings
    return []
  }, [step, allWarnings])
  useEffect(()=>{persistDraft(draft);localStorage.setItem('nearnest:host-onboarding:step',String(step))},[draft,step])
  const update=<K extends keyof HostForm>(key:K,value:HostForm[K])=>setDraft(current=>({...current,[key]:value}))
  const updateRoom=(id:string,patch:Partial<HostRoom>)=>update('rooms',draft.rooms.map(room=>room.id===id?{...room,...patch}:room))
  const validate=()=>{
    const issues:string[]=[]
    if(step===0){if(draft.fullName.trim().length<2)issues.push('Enter your full name.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email))issues.push('Enter a valid email address.');if(draft.mobile.replace(/\D/g,'').length!==10)issues.push('Enter a 10-digit mobile number.');if(!existingAccount&&draft.password.length<8)issues.push('Password must be at least 8 characters.')}
    if(step===1){if(draft.name.trim().length<2)issues.push('Enter your PG or property name.');if(draft.description.trim().length<20)issues.push('Add a description with at least 20 characters.');if(!draft.propertyType)issues.push('Choose a property type.');if(!draft.genderPreference)issues.push('Choose a gender preference.')}
    if(step===2){if(draft.address.trim().length<5)issues.push('Enter the full property address.');if(draft.city.trim().length<2)issues.push('Enter a city.');if(draft.locality.trim().length<2)issues.push('Enter a locality.');if(!/^\d{6}$/.test(draft.pinCode))issues.push('Enter a 6-digit PIN code.')}
    if(step===3){if(draft.rooms.length===0)issues.push('Add at least one room type.');draft.rooms.forEach((room,index)=>{if(!room.rent||Number(room.rent)<=0)issues.push(`Room ${index+1}: enter a monthly rent.`);if(room.deposit===''||Number(room.deposit)<0)issues.push(`Room ${index+1}: enter a security deposit.`);if(!room.totalBeds||Number(room.totalBeds)<1)issues.push(`Room ${index+1}: enter total beds.`);if(room.availableBeds===''||Number(room.availableBeds)<0||Number(room.availableBeds)>Number(room.totalBeds))issues.push(`Room ${index+1}: available beds must be between zero and total beds.`)})}
    setErrors(issues);return issues.length===0
  }
  const next=()=>{if(step===0&&!hostAccount&&!existingAccount){if(!validate())return;const demoUser={id:draft.email.toLowerCase(),email:draft.email.toLowerCase(),role:'Host' as const,fullName:draft.fullName.trim(),mobile:draft.mobile};setDemoUser(demoUser);saveHostProfile({fullName:demoUser.fullName||'',email:demoUser.email,mobile:demoUser.mobile||'',avatar:'',emailNotifications:true,enquiryNotifications:true})}else if(step===0&&user){if(!validate())return;setDemoUser({...user,email:draft.email.toLowerCase(),role:'Host',fullName:draft.fullName.trim(),mobile:draft.mobile});saveHostProfile({fullName:draft.fullName.trim(),email:draft.email.toLowerCase(),mobile:draft.mobile,avatar:'',emailNotifications:true,enquiryNotifications:true})}else if(!validate())return;setErrors([]);setStep(current=>Math.min(current+1,6));window.scrollTo({top:0,behavior:'smooth'})}
  const back=()=>{setErrors([]);setStep(current=>Math.max(current-1,hostAccount?1:0));window.scrollTo({top:0,behavior:'smooth'})}
  const submit=()=>{if(!validate())return;const activeUser=getDemoUser();if(!activeUser){setStep(0);setErrors(['Complete your host information first.']);return}const now=new Date().toISOString();const property:HostProperty={id:`host-${Date.now()}`,ownerId:activeUser.id,ownerEmail:activeUser.email,name:draft.name.trim(),propertyType:draft.propertyType,description:draft.description.trim(),genderPreference:draft.genderPreference,floors:draft.floors,totalRooms:draft.totalRooms,address:draft.address.trim(),country:draft.country.trim()||'India',state:draft.state.trim()||'Karnataka',city:draft.city.trim(),locality:draft.locality.trim(),pinCode:draft.pinCode,landmark:draft.landmark.trim(),rooms:draft.rooms.map(room=>({...room,totalBeds:String(Number(room.totalBeds)),availableBeds:String(Number(room.availableBeds))})),amenities:draft.amenities,photos:draft.photos,coverIndex:draft.coverIndex,status:'Pending Review',createdAt:now,updatedAt:now,...(allWarnings.length>0?{duplicateWarnings:allWarnings}:{})};saveHostProperty(property);localStorage.removeItem('nearnest:host-onboarding:draft');localStorage.removeItem('nearnest:host-onboarding:step');notify(allWarnings.length>0?'Listing saved as Pending Review with duplicate alerts.':'Listing saved as Pending Review.');navigate('/host/dashboard?tab=properties')}
  const pageTitle=useMemo(()=>stages[step],[step])
  return <><Header minimal/><main className="host-onboarding-page"><div className="host-onboarding-wrap"><Link className="host-back-link" to={hostAccount?'/host/dashboard':'/become-a-host'}><ArrowLeft size={16}/>{hostAccount?'Back to dashboard':'Back to Become a Host'}</Link><div className="host-onboarding-heading"><div><p className="host-eyebrow">HOST ONBOARDING</p><h1>{step===0?(upgrade?'Become a Host':'Create your Host Account'):pageTitle}</h1><p>{step===6?'Review your property details before submission.':`Step ${step+1} of ${stages.length}`}</p></div><span className="host-status-note">New listings start as Pending Review</span></div>
    <div className="host-progress" aria-label={`Step ${step+1} of ${stages.length}`}><div style={{width:`${((step+1)/stages.length)*100}%`}}/></div><div className="host-step-labels">{stages.map((label,index)=><span key={label} className={index===step?'current':index<step?'complete':''}>{index+1}. {label}</span>)}</div>
    <section className="host-form-card">
      {step===0&&<div className="host-form-grid">{existingAccount&&<p className="host-form-help full-width">Your current account will be upgraded to a Host profile. Use the same account email.</p>}<Field label="Full name" required><input value={draft.fullName} onChange={e=>update('fullName',e.target.value)} autoComplete="name" placeholder="Your full name"/></Field><Field label="Email" required><input type="email" value={draft.email} onChange={e=>update('email',e.target.value)} autoComplete="email" placeholder="you@example.com"/></Field><Field label="Mobile number" required><input type="tel" inputMode="numeric" maxLength={10} value={draft.mobile} onChange={e=>update('mobile',e.target.value.replace(/\D/g,''))} autoComplete="tel" placeholder="10-digit mobile number"/></Field>{!existingAccount&&<Field label="Password" hint="At least 8 characters" required><input type="password" value={draft.password} onChange={e=>update('password',e.target.value)} autoComplete="new-password" placeholder="Create a password"/></Field>}</div>}
      {step===1&&<PropertyForm draft={draft} update={update}/>}
      {step===2&&<div className="host-form-grid"><Field label="Full address" required className="full-width"><textarea rows={3} value={draft.address} onChange={e=>update('address',e.target.value)} placeholder="Building, street, and area"/></Field><Field label="Country"><input value={draft.country} onChange={e=>update('country',e.target.value)} placeholder="e.g. India"/></Field><Field label="State / Province"><input value={draft.state} onChange={e=>update('state',e.target.value)} placeholder="e.g. Karnataka"/></Field><Field label="City" required><input value={draft.city} onChange={e=>update('city',e.target.value)}/></Field><Field label="Locality" required><input value={draft.locality} onChange={e=>update('locality',e.target.value)} placeholder="e.g. Koramangala"/></Field><Field label="PIN / Postal code" required><input inputMode="numeric" maxLength={6} value={draft.pinCode} onChange={e=>update('pinCode',e.target.value.replace(/\D/g,''))} placeholder="6 digits"/></Field><Field label="Nearby college, office, or landmark"><input value={draft.landmark} onChange={e=>update('landmark',e.target.value)} placeholder="e.g. Christ University"/></Field></div>}
      {step===3&&<div className="host-rooms-editor"><div className="host-form-help">Add each room type you offer. Available beds cannot exceed total beds.</div>{draft.rooms.map((room,index)=><RoomForm key={room.id} room={room} index={index} update={patch=>updateRoom(room.id,patch)} remove={()=>update('rooms',draft.rooms.filter(item=>item.id!==room.id))} canRemove={draft.rooms.length>1}/>)}<button type="button" className="host-btn host-btn-secondary" onClick={()=>update('rooms',[...draft.rooms,{id:makeId(),type:'Double Sharing',rent:'',deposit:'',totalBeds:'',availableBeds:'',expectedDate:''}])}><Plus size={16}/>Add room type</button></div>}
      {step===4&&<div className="host-facility-grid">{facilities.map(item=><label className="host-facility-option" key={item}><input type="checkbox" checked={draft.amenities.includes(item)} onChange={()=>update('amenities',draft.amenities.includes(item)?draft.amenities.filter(x=>x!==item):[...draft.amenities,item])}/><span><Check size={15}/></span>{item}</label>)}</div>}
      {step===5&&<PhotoUploader photos={draft.photos} coverIndex={draft.coverIndex} onPhotos={photos=>update('photos',photos)} onCover={index=>update('coverIndex',index)}/>}
      {step===6&&<Review draft={draft} onEdit={setStep} warnings={allWarnings}/>}
      {step!==6&&stepWarnings.length>0&&<DuplicateAlertBox warnings={stepWarnings}/>}
      {errors.length>0&&<div className="host-errors" role="alert"><strong>Please check the following:</strong><ul>{errors.map(error=><li key={error}>{error}</li>)}</ul></div>}
      <div className="host-form-actions">{step>=(hostAccount?2:1)?<button type="button" className="host-btn host-btn-secondary" onClick={back}><ChevronLeft size={17}/> Back</button>:<span/>}{step<6?<button type="button" className="host-btn host-btn-primary" onClick={next}>Continue <ChevronRight size={17}/></button>:<button type="button" className="host-btn host-btn-primary" onClick={submit}>Submit Listing <ArrowRight size={17}/></button>}</div>
    </section><p className="host-demo-note">Demo submission only. Your listing remains Pending Review until a backend review workflow is connected.</p></div></main><Footer/></>
}

function Field({label,required=false,hint,className='',children}:{label:string;required?:boolean;hint?:string;className?:string;children:ReactNode}){return <label className={`host-field ${className}`}><span>{label}{required&&<b> *</b>}</span>{children}{hint&&<small>{hint}</small>}</label>}

function PropertyForm({draft,update}:{draft:HostForm;update:<K extends keyof HostForm>(key:K,value:HostForm[K])=>void}){return <div className="host-form-grid"><Field label="PG / property name" required><input value={draft.name} onChange={e=>update('name',e.target.value)} placeholder="e.g. Green View PG"/></Field><Field label="Property type" required><select value={draft.propertyType} onChange={e=>update('propertyType',e.target.value)}><option>PG / Hostel</option><option>Co-living</option><option>Shared apartment</option><option>Other</option></select></Field><Field label="Description" required hint="At least 20 characters" className="full-width"><textarea rows={4} value={draft.description} onChange={e=>update('description',e.target.value)} placeholder="Describe the accommodation, rooms, and what residents can expect."/></Field><Field label="Gender preference" required><select value={draft.genderPreference} onChange={e=>update('genderPreference',e.target.value)}><option>Unisex</option><option>Women</option><option>Men</option></select></Field><Field label="Number of floors"><input type="number" min="0" value={draft.floors} onChange={e=>update('floors',e.target.value)} placeholder="Optional"/></Field><Field label="Total rooms"><input type="number" min="0" value={draft.totalRooms} onChange={e=>update('totalRooms',e.target.value)} placeholder="Optional"/></Field></div>}

function RoomForm({room,index,update,remove,canRemove}:{room:HostRoom;index:number;update:(patch:Partial<HostRoom>)=>void;remove:()=>void;canRemove:boolean}){return <div className="host-room-card"><div className="host-room-card-heading"><h3>Room type {index+1}</h3>{canRemove&&<button type="button" className="host-icon-btn danger" aria-label={`Remove room type ${index+1}`} onClick={remove}><Trash2 size={17}/></button>}</div><div className="host-form-grid"><Field label="Room type" required><select value={room.type} onChange={e=>update({type:e.target.value})}>{roomTypes.map(type=><option key={type}>{type}</option>)}</select></Field><Field label="Monthly rent (₹)" required><input type="number" min="1" value={room.rent} onChange={e=>update({rent:e.target.value})} placeholder="12000"/></Field><Field label="Security deposit (₹)" required><input type="number" min="0" value={room.deposit} onChange={e=>update({deposit:e.target.value})} placeholder="12000"/></Field><Field label="Total beds" required><input type="number" min="1" value={room.totalBeds} onChange={e=>update({totalBeds:e.target.value,availableBeds:room.availableBeds&&Number(room.availableBeds)>Number(e.target.value)?e.target.value:room.availableBeds})} placeholder="4"/></Field><Field label="Available beds" required><input type="number" min="0" max={room.totalBeds||undefined} value={room.availableBeds} onChange={e=>update({availableBeds:e.target.value})} placeholder="2"/></Field><Field label="Expected availability date"><input type="date" value={room.expectedDate} onChange={e=>update({expectedDate:e.target.value})}/></Field></div></div>}

function PhotoUploader({photos,coverIndex,onPhotos,onCover}:{photos:string[];coverIndex:number;onPhotos:(photos:string[])=>void;onCover:(index:number)=>void}){
  const [message,setMessage]=useState('')
  const addFiles=(event:ChangeEvent<HTMLInputElement>)=>{const files=Array.from(event.target.files||[]);if(!files.length)return;setMessage('');const accepted=files.filter(file=>file.type.startsWith('image/')&&file.size<=750*1024);if(accepted.length<files.length)setMessage('Choose image files smaller than 750 KB each.');if(photos.length+accepted.length>6){setMessage('You can add up to 6 photos.');event.target.value='';return}if(!accepted.length){event.target.value='';return}Promise.all(accepted.map(file=>new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('File could not be read'));reader.readAsDataURL(file)}))).then(result=>{onPhotos([...photos,...result]);if(photos.length===0)onCover(0)}).catch(()=>setMessage('One or more images could not be read.'));event.target.value=''}
  return <div className="host-uploader"><input id="host-image-upload" type="file" accept="image/*" multiple onChange={addFiles}/><label htmlFor="host-image-upload" className="host-upload-target"><ImagePlus size={27}/><strong>Add property photos</strong><span>Choose up to 6 images, 750 KB each. Select a cover photo below.</span><span className="host-btn host-btn-secondary"><Upload size={15}/>Choose images</span></label>{message&&<p className="host-upload-message">{message}</p>}{photos.length>0&&<div className="host-photo-grid">{photos.map((photo,index)=><article className={`host-photo-item ${coverIndex===index?'cover':''}`} key={`${index}-${photo.slice(0,18)}`}><img src={photo} alt={`Selected property ${index+1}`}/><div><button type="button" className="host-photo-cover" onClick={()=>onCover(index)}>{coverIndex===index?'Cover photo':'Set as cover'}</button><button type="button" className="host-icon-btn danger" aria-label={`Remove photo ${index+1}`} onClick={()=>{const next=photos.filter((_,i)=>i!==index);onPhotos(next);if(index===coverIndex)onCover(Math.max(0,index-1));else if(index<coverIndex)onCover(coverIndex-1)}}><X size={16}/></button></div></article>)}</div>}</div>
}

function DuplicateAlertBox({warnings}:{warnings:DuplicateWarning[]}){
  const hasHigh = warnings.some((warning) => warning.severity === 'high')
  return (
    <div className={`duplicate-alert-box ${hasHigh ? 'high' : 'medium'}`} role="alert">
      <div className="duplicate-alert-head">
        <ShieldAlert size={18} aria-hidden="true" />
        <strong>Possible duplicate or unusual listing detected ({warnings.length})</strong>
      </div>
      <ul>
        {warnings.map((warning, index) => (
          <li key={`${warning.code}-${index}`}>
            <strong>{warning.title}:</strong> {warning.detail}
          </li>
        ))}
      </ul>
      <small>Automated demo check — manual verification is required before publishing.</small>
    </div>
  )
}

function Review({draft,onEdit,warnings}:{draft:HostForm;onEdit:(step:number)=>void;warnings:DuplicateWarning[]}){return <div className="host-review"><div className="host-review-top"><div><p className="host-eyebrow">LISTING SUMMARY</p><h2>{draft.name||'Your PG listing'}</h2><p>{draft.propertyType} · {draft.locality||'Locality'}, {draft.city}</p></div><span className="host-status-badge pending">Pending Review</span></div>{warnings.length>0?<DuplicateAlertBox warnings={warnings}/>:<div className="duplicate-clean-note"><Check size={16} aria-hidden="true"/><span>Automated demo check: no duplicate name, address, photo, or pricing alerts detected.</span></div>}<div className="host-review-photo">{draft.photos.length>0?<img src={draft.photos[draft.coverIndex]||draft.photos[0]} alt="Cover preview"/>:<div><ImagePlus size={24}/>No property photos added</div>}</div><ReviewGroup title="Host information" step={0} onEdit={onEdit}>{draft.fullName} · {draft.email} · {draft.mobile}</ReviewGroup><ReviewGroup title="Property information" step={1} onEdit={onEdit}>{draft.description}<br/>Preference: {draft.genderPreference} · {draft.floors||'—'} floors · {draft.totalRooms||'—'} rooms</ReviewGroup><ReviewGroup title="Location" step={2} onEdit={onEdit}>{draft.address}, {draft.locality}, {draft.city}, {draft.state}, {draft.country} {draft.pinCode}{draft.landmark&&<><br/>Near {draft.landmark}</>}</ReviewGroup><ReviewGroup title="Rooms & pricing" step={3} onEdit={onEdit}>{draft.rooms.map(room=><p key={room.id}>{room.type} · {room.totalBeds} beds ({room.availableBeds} available) · ₹{room.rent}/month · ₹{room.deposit} deposit</p>)}</ReviewGroup><ReviewGroup title="Facilities & photos" step={4} onEdit={onEdit}>{draft.amenities.length?draft.amenities.join(' · '):'No facilities selected'}<p>{draft.photos.length} photo(s) added</p></ReviewGroup></div>}
function ReviewGroup({title,step,onEdit,children}:{title:string;step:number;onEdit:(step:number)=>void;children:ReactNode}){return <section className="host-review-group"><div><h3>{title}</h3><div>{children}</div></div><button type="button" className="host-text-btn" onClick={()=>onEdit(step)}>Edit</button></section>}
