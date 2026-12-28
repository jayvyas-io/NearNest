import { useSyncExternalStore } from 'react'
import { findSampleProperty, properties, type Property } from './data'

export type VisitEnquiry = { id: string; propertyId: string; phone: string; room: string; moveIn: string; createdAt: string; contacted?: boolean; tenantName?: string; tenantEmail?: string; message?: string; status?: 'New' | 'Contacted' | 'Resolved' | 'Archived' }
export type NewVisitEnquiry = Omit<VisitEnquiry, 'id' | 'createdAt' | 'contacted' | 'status'>
export type DraftListing = { name: string; locality: string; room: string; rent: string }
export type UserRole = 'Tenant' | 'Host' | 'PG Owner' | 'Admin'
export type DemoUser = { id: string; email: string; role: UserRole; fullName?: string; mobile?: string }
export type HostListingStatus = 'Draft' | 'Pending Review' | 'Active' | 'Rejected' | 'Unpublished'
export type HostRoom = { id: string; type: string; rent: string; deposit: string; totalBeds: string; availableBeds: string; expectedDate: string }
export type HostProperty = {
  id: string; ownerId: string; ownerEmail: string; name: string; propertyType: string; description: string; genderPreference: string;
  floors: string; totalRooms: string; address: string; city: string; locality: string; pinCode: string; landmark: string;
  rooms: HostRoom[]; amenities: string[]; photos: string[]; coverIndex: number; status: HostListingStatus; createdAt: string; updatedAt: string;
}
export type HostProfile = { fullName: string; email: string; mobile: string; avatar: string; emailNotifications: boolean; enquiryNotifications: boolean }
const read = <T,>(key: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(key) || 'null') as T ?? fallback } catch { return fallback } }

const DEMO_USER_KEY = 'nearnest:demo-user'
let lastDemoUserRaw: string | null | undefined
let lastDemoUserParsed: DemoUser | null = null
const demoUserListeners = new Set<() => void>()

const readDemoUserSnapshot = (): DemoUser | null => {
  const raw = localStorage.getItem(DEMO_USER_KEY)
  if (raw === lastDemoUserRaw) return lastDemoUserParsed
  lastDemoUserRaw = raw
  try {
    lastDemoUserParsed = raw ? (JSON.parse(raw) as DemoUser) : null
  } catch {
    lastDemoUserParsed = null
  }
  return lastDemoUserParsed
}

const notifyDemoUserListeners = () => {
  demoUserListeners.forEach((listener) => listener())
}

const subscribeDemoUser = (listener: () => void) => {
  demoUserListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DEMO_USER_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    demoUserListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const useDemoUser = () => useSyncExternalStore(subscribeDemoUser, readDemoUserSnapshot, () => null)

// Browser-only demo service. Replace these functions with REST calls when the API is ready.
export const getEnquiries = () => read<VisitEnquiry[]>('nearnest:enquiries', [])
export const submitEnquiry = (enquiry: NewVisitEnquiry) => {
  const next = [...getEnquiries(), { ...enquiry, id: `${enquiry.propertyId}-${Date.now()}`, status: 'New' as const, createdAt: new Date().toISOString() }]
  localStorage.setItem('nearnest:enquiries', JSON.stringify(next))
  return next
}
export const updateEnquiry = (index: number, patch: Partial<VisitEnquiry>) => {
  const next = getEnquiries().map((enquiry, i) => i === index ? { ...enquiry, ...patch } : enquiry)
  localStorage.setItem('nearnest:enquiries', JSON.stringify(next))
  return next
}
export const getOwnerListings = () => read<DraftListing[]>('nearnest:owner-listings', [])
export const saveOwnerListing = (listing: DraftListing) => {
  const next = [...getOwnerListings(), listing]
  localStorage.setItem('nearnest:owner-listings', JSON.stringify(next))
  return next
}
export const removeOwnerListing = (index: number) => {
  const next = getOwnerListings().filter((_, i) => i !== index)
  localStorage.setItem('nearnest:owner-listings', JSON.stringify(next))
  return next
}
export const loginUser = (email: string, role: string, fullName?: string) => {
  const normalized = email.trim().toLowerCase()
  const existing = getDemoUser()
  const profile = readHostProfile()
  const resolvedName = fullName?.trim()
    || (existing?.email === normalized ? existing.fullName : undefined)
    || (profile?.email.toLowerCase() === normalized ? profile.fullName : undefined)
  const resolvedMobile = existing?.email === normalized
    ? existing.mobile
    : profile?.email.toLowerCase() === normalized
      ? profile.mobile
      : undefined
  const demoUser: DemoUser = {
    id: existing?.email === normalized ? existing.id : normalized,
    email: normalized,
    role: role as UserRole,
    ...(resolvedName ? { fullName: resolvedName } : {}),
    ...(resolvedMobile ? { mobile: resolvedMobile } : {}),
  }
  setDemoUser(demoUser)
  return demoUser
}
export const registerUser = loginUser

export const getDemoUser = () => readDemoUserSnapshot()
export const setDemoUser = (user: DemoUser) => {
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user))
  notifyDemoUserListeners()
}
export const logoutDemoUser = () => {
  localStorage.removeItem(DEMO_USER_KEY)
  notifyDemoUserListeners()
}
let lastHostPropsRaw: string | null | undefined
let lastHostPropsParsed: HostProperty[] = []
const hostPropsListeners = new Set<() => void>()

const readHostPropsSnapshot = (): HostProperty[] => {
  const raw = localStorage.getItem('nearnest:host-properties')
  if (raw === lastHostPropsRaw) return lastHostPropsParsed
  lastHostPropsRaw = raw
  try {
    const parsed = raw ? (JSON.parse(raw) as HostProperty[]) : []
    lastHostPropsParsed = Array.isArray(parsed) ? parsed : []
  } catch {
    lastHostPropsParsed = []
  }
  return lastHostPropsParsed
}

const notifyHostPropsListeners = () => {
  hostPropsListeners.forEach((listener) => listener())
}

const subscribeHostProps = (listener: () => void) => {
  hostPropsListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === 'nearnest:host-properties') listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    hostPropsListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const useHostProperties = () => useSyncExternalStore(subscribeHostProps, readHostPropsSnapshot, () => [])

export const readHostProfile = (): HostProfile | null => read<HostProfile | null>('nearnest:host-profile', null)
export const saveHostProfile = (profile: HostProfile) => localStorage.setItem('nearnest:host-profile', JSON.stringify(profile))
export const getHostProperties = () => readHostPropsSnapshot()
export const getHostPropertiesForOwner = (ownerId: string) => getHostProperties().filter((property) => property.ownerId === ownerId)
export const saveHostProperty = (property: HostProperty) => {
  const current = getHostProperties()
  const exists = current.some((item) => item.id === property.id && item.ownerId === property.ownerId)
  const next = exists ? current.map((item) => item.id === property.id && item.ownerId === property.ownerId ? property : item) : [...current, property]
  localStorage.setItem('nearnest:host-properties', JSON.stringify(next))
  notifyHostPropsListeners()
  return property
}
export const updateHostProperty = (id: string, ownerId: string, patch: Partial<HostProperty>) => {
  const current = getHostProperties()
  const target = current.find((item) => item.id === id && item.ownerId === ownerId)
  if (!target) return null
  const updated = { ...target, ...patch, updatedAt: new Date().toISOString() }
  localStorage.setItem('nearnest:host-properties', JSON.stringify(current.map((item) => item.id === id && item.ownerId === ownerId ? updated : item)))
  notifyHostPropsListeners()
  return updated
}
export const deleteHostProperty = (id: string, ownerId: string) => {
  const next = getHostProperties().filter((item) => item.id !== id || item.ownerId !== ownerId)
  localStorage.setItem('nearnest:host-properties', JSON.stringify(next))
  notifyHostPropsListeners()
  return next
}
export const getHostEnquiries = (ownerId: string) => {
  const propertyIds = new Set(getHostPropertiesForOwner(ownerId).map((property) => property.id))
  return getEnquiries().filter((enquiry) => propertyIds.has(enquiry.propertyId))
}
export const updateHostEnquiryStatus = (id: string, ownerId: string, status: NonNullable<VisitEnquiry['status']>) => {
  const enquiries = getEnquiries()
  const index = enquiries.findIndex((enquiry) => enquiry.id === id && getHostPropertiesForOwner(ownerId).some((property) => property.id === enquiry.propertyId))
  if (index < 0) return null
  return updateEnquiry(index, { status, contacted: status === 'Contacted' || status === 'Resolved' })[index]
}

export const getSamplePropertyBeds = (propertyId: string, defaultBeds: number): number => {
  const raw = localStorage.getItem(`nearnest:beds:${propertyId}`)
  if (raw === null) return defaultBeds
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : defaultBeds
}

export const setSamplePropertyBeds = (propertyId: string, beds: number) => {
  localStorage.setItem(`nearnest:beds:${propertyId}`, String(beds))
}

export const hostPropertyToProperty = (property: HostProperty): Property & { hostRooms?: HostRoom[] } => {
  const photos = property.photos.length > 0
    ? [
        property.photos[property.coverIndex] ?? property.photos[0],
        ...property.photos.filter((_, index) => index !== property.coverIndex),
      ]
    : []
  const primaryRoom = property.rooms[0]
  const totalBeds = property.rooms.reduce((sum, room) => sum + (Number(room.availableBeds) || 0), 0)
  const genderLabel = property.genderPreference === 'Women'
    ? 'Girls PG'
    : property.genderPreference === 'Men'
      ? 'Boys PG'
      : 'Unisex PG'
  return {
    id: property.id,
    name: property.name,
    locality: property.locality,
    nearby: property.landmark || property.city || 'Bangalore',
    room: primaryRoom?.type || 'Single Sharing',
    gender: genderLabel,
    rent: Number(primaryRoom?.rent) || 0,
    deposit: Number(primaryRoom?.deposit) || 0,
    distance: 0.5,
    availability: property.status === 'Active' ? (totalBeds > 0 ? `${totalBeds} beds left` : 'Waitlist') : property.status,
    amenities: property.amenities,
    image: photos[0] || '',
    images: photos,
    description: property.description,
    beds: totalBeds,
    food: property.amenities.some((item) => item.toLowerCase().includes('food') || item.toLowerCase().includes('meal')),
    hostRooms: property.rooms,
  }
}

export const resolvePropertyById = (id?: string): (Property & { hostRooms?: HostRoom[] }) | undefined => {
  if (!id) return undefined
  const sample = findSampleProperty(id)
  if (sample) return sample
  const hostProperty = getHostProperties().find((property) => property.id === id)
  return hostProperty ? hostPropertyToProperty(hostProperty) : undefined
}

export const resolvePropertyName = (id?: string): string => {
  if (!id) return 'Unknown property'
  const match = properties.find((property) => property.id === id)
  if (match) return match.name
  const hostProperty = getHostProperties().find((property) => property.id === id)
  return hostProperty?.name ?? 'Unknown property'
}
