import { useSyncExternalStore } from 'react'
import { CURRENCIES, findSampleProperty, LOCALITY_COORDS, properties, type CurrencyCode, type Property } from './data'
import type { DuplicateWarning } from './utils/duplicateCheck'

export type VisitEnquiry = { id: string; propertyId: string; phone: string; room: string; moveIn: string; createdAt: string; contacted?: boolean; tenantId?: string; tenantName?: string; tenantEmail?: string; message?: string; status?: 'New' | 'Contacted' | 'Resolved' | 'Archived' }
export type BookingStatus = 'Pending' | 'Confirmed' | 'Declined' | 'Cancelled'
export type BookingRequest = {
  id: string; propertyId: string; room: string; moveInDate: string; rentINR: number; depositINR: number;
  tenantId: string; tenantName: string; phone: string; note?: string; status: BookingStatus; createdAt: string; updatedAt: string;
}
export type AppNotification = {
  id: string; type: 'booking' | 'enquiry' | 'availability' | 'message'; title: string; message: string; link: string; read: boolean; createdAt: string;
}
export type PropertyReview = {
  id: string; propertyId: string; authorId: string; authorName: string; rating: number; tags: string[]; comment: string; createdAt: string;
}
export type ChatMessage = {
  id: string; sender: 'tenant' | 'owner'; senderName: string; text: string; createdAt: string;
}
export type ChatThread = {
  id: string; propertyId: string; tenantId: string; tenantName: string; messages: ChatMessage[];
  unreadForTenant: number; unreadForOwner: number; updatedAt: string;
}
export type NewVisitEnquiry = Omit<VisitEnquiry, 'id' | 'createdAt' | 'contacted' | 'status'>
export type DraftListing = { name: string; locality: string; room: string; rent: string }
export type UserRole = 'Tenant' | 'Host' | 'PG Owner' | 'Admin'
export type DemoUser = { id: string; email: string; role: UserRole; fullName?: string; mobile?: string }
export type HostListingStatus = 'Draft' | 'Pending Review' | 'Active' | 'Rejected' | 'Unpublished'
export type HostRoom = { id: string; type: string; rent: string; deposit: string; totalBeds: string; availableBeds: string; expectedDate: string }
export type HostProperty = {
  id: string; ownerId: string; ownerEmail: string; name: string; propertyType: string; description: string; genderPreference: string;
  floors: string; totalRooms: string; address: string; country?: string; state?: string; city: string; locality: string; pinCode: string; landmark: string;
  rooms: HostRoom[]; amenities: string[]; photos: string[]; coverIndex: number; status: HostListingStatus; createdAt: string; updatedAt: string;
  duplicateWarnings?: DuplicateWarning[];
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

const CURRENCY_KEY = 'nearnest:currency'
const currencyListeners = new Set<() => void>()

const readCurrencySnapshot = (): CurrencyCode => {
  const raw = localStorage.getItem(CURRENCY_KEY)
  if (raw && raw in CURRENCIES) return raw as CurrencyCode
  return 'INR'
}

const subscribeCurrency = (listener: () => void) => {
  currencyListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CURRENCY_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    currencyListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const useCurrency = () => useSyncExternalStore(subscribeCurrency, readCurrencySnapshot, () => 'INR' as CurrencyCode)
export const getCurrency = () => readCurrencySnapshot()
export const setCurrency = (code: CurrencyCode) => {
  localStorage.setItem(CURRENCY_KEY, code)
  currencyListeners.forEach((listener) => listener())
}

const COMPARE_KEY = 'nearnest:compare'
export const MAX_COMPARE_ITEMS = 4
let lastCompareRaw: string | null | undefined
let lastCompareParsed: string[] = []
const compareListeners = new Set<() => void>()

const readCompareSnapshot = (): string[] => {
  const raw = localStorage.getItem(COMPARE_KEY)
  if (raw === lastCompareRaw) return lastCompareParsed
  lastCompareRaw = raw
  try {
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    lastCompareParsed = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string').slice(0, MAX_COMPARE_ITEMS) : []
  } catch {
    lastCompareParsed = []
  }
  return lastCompareParsed
}

const notifyCompareListeners = () => {
  compareListeners.forEach((listener) => listener())
}

const subscribeCompare = (listener: () => void) => {
  compareListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === COMPARE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    compareListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const useCompareIds = () => useSyncExternalStore(subscribeCompare, readCompareSnapshot, () => [])
export const getCompareIds = () => readCompareSnapshot()
export const toggleCompareId = (id: string): { ids: string[]; added: boolean; limitReached: boolean } => {
  const current = readCompareSnapshot()
  if (current.includes(id)) {
    const next = current.filter((item) => item !== id)
    localStorage.setItem(COMPARE_KEY, JSON.stringify(next))
    notifyCompareListeners()
    return { ids: next, added: false, limitReached: false }
  }
  if (current.length >= MAX_COMPARE_ITEMS) {
    return { ids: current, added: false, limitReached: true }
  }
  const next = [...current, id]
  localStorage.setItem(COMPARE_KEY, JSON.stringify(next))
  notifyCompareListeners()
  return { ids: next, added: true, limitReached: false }
}
export const removeCompareId = (id: string) => {
  const next = readCompareSnapshot().filter((item) => item !== id)
  localStorage.setItem(COMPARE_KEY, JSON.stringify(next))
  notifyCompareListeners()
  return next
}
export const clearCompareIds = () => {
  localStorage.setItem(COMPARE_KEY, '[]')
  notifyCompareListeners()
}

// Browser-only demo service. Replace these functions with REST calls when the API is ready.
function createJsonStore<T>(key: string, fallback: T) {
  let lastRaw: string | null | undefined
  let lastParsed: T = fallback
  const listeners = new Set<() => void>()

  const getSnapshot = (): T => {
    const raw = localStorage.getItem(key)
    if (raw === lastRaw) return lastParsed
    lastRaw = raw
    try {
      const parsed = raw ? (JSON.parse(raw) as T) : fallback
      lastParsed = parsed ?? fallback
    } catch {
      lastParsed = fallback
    }
    return lastParsed
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === key) listener()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  }

  const write = (value: T) => {
    localStorage.setItem(key, JSON.stringify(value))
    listeners.forEach((listener) => listener())
    return value
  }

  return { getSnapshot, subscribe, write }
}

const notificationsStore = createJsonStore<AppNotification[]>('nearnest:notifications', [])
const bookingsStore = createJsonStore<BookingRequest[]>('nearnest:bookings', [])
const reviewsStore = createJsonStore<PropertyReview[]>('nearnest:reviews', [])
const messagesStore = createJsonStore<ChatThread[]>('nearnest:messages', [])

export const useNotifications = () => useSyncExternalStore(notificationsStore.subscribe, notificationsStore.getSnapshot, () => [])
export const getNotifications = () => notificationsStore.getSnapshot()
export const pushNotification = (input: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => {
  const item: AppNotification = {
    ...input,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    read: false,
    createdAt: new Date().toISOString(),
  }
  const current = notificationsStore.getSnapshot()
  return notificationsStore.write([item, ...current].slice(0, 100))
}
export const markNotificationRead = (id: string) => {
  const next = notificationsStore.getSnapshot().map((item) => item.id === id ? { ...item, read: true } : item)
  return notificationsStore.write(next)
}
export const markAllNotificationsRead = () => {
  const next = notificationsStore.getSnapshot().map((item) => item.read ? item : { ...item, read: true })
  return notificationsStore.write(next)
}
export const clearNotifications = () => notificationsStore.write([])

export const useBookings = () => useSyncExternalStore(bookingsStore.subscribe, bookingsStore.getSnapshot, () => [])
export const getBookings = () => bookingsStore.getSnapshot()
export const adjustPropertyBeds = (propertyId: string, delta: number) => {
  const sample = findSampleProperty(propertyId)
  if (sample) {
    const current = getSamplePropertyBeds(sample.id, sample.beds)
    const next = Math.max(0, current + delta)
    setSamplePropertyBeds(sample.id, next)
    return next
  }
  const hostProperty = getHostProperties().find((item) => item.id === propertyId)
  if (hostProperty && hostProperty.rooms.length > 0) {
    const updatedRooms = hostProperty.rooms.map((room, index) => {
      if (index !== 0) return room
      const cur = Number(room.availableBeds) || 0
      const next = Math.max(0, cur + delta)
      const total = Math.max(Number(room.totalBeds) || 0, next)
      return { ...room, availableBeds: String(next), totalBeds: String(total) }
    })
    updateHostProperty(hostProperty.id, hostProperty.ownerId, { rooms: updatedRooms })
    return updatedRooms.reduce((sum, r) => sum + (Number(r.availableBeds) || 0), 0)
  }
  return null
}

export const createBookingRequest = (input: Omit<BookingRequest, 'id' | 'status' | 'createdAt' | 'updatedAt'>) => {
  const now = new Date().toISOString()
  const booking: BookingRequest = {
    ...input,
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  }
  bookingsStore.write([booking, ...bookingsStore.getSnapshot()])
  pushNotification({
    type: 'booking',
    title: 'Booking request submitted',
    message: `${resolvePropertyName(input.propertyId)} (${input.room}) move-in ${input.moveInDate} is pending owner confirmation.`,
    link: '/account/bookings',
  })
  return booking
}

export const updateBookingStatus = (id: string, nextStatus: BookingStatus) => {
  const current = bookingsStore.getSnapshot()
  const target = current.find((item) => item.id === id)
  if (!target || target.status === nextStatus) return current

  if (nextStatus === 'Confirmed' && target.status !== 'Confirmed') {
    adjustPropertyBeds(target.propertyId, -1)
  } else if (nextStatus === 'Cancelled' && target.status === 'Confirmed') {
    adjustPropertyBeds(target.propertyId, 1)
  }

  const now = new Date().toISOString()
  const next = current.map((item) => item.id === id ? { ...item, status: nextStatus, updatedAt: now } : item)
  bookingsStore.write(next)

  const name = resolvePropertyName(target.propertyId)
  const titleMap: Record<BookingStatus, string> = {
    Pending: 'Booking updated to Pending',
    Confirmed: 'Booking confirmed',
    Declined: 'Booking declined',
    Cancelled: 'Booking cancelled',
  }
  const msgMap: Record<BookingStatus, string> = {
    Pending: `Your request for ${name} is pending review.`,
    Confirmed: `Your ${target.room} booking at ${name} (move-in ${target.moveInDate}) was confirmed in this demo.`,
    Declined: `Your ${target.room} booking request at ${name} was declined by the owner.`,
    Cancelled: `Your booking request for ${name} has been cancelled${target.status === 'Confirmed' ? ' and 1 bed was restored' : ''}.`,
  }
  pushNotification({
    type: 'booking',
    title: titleMap[nextStatus],
    message: msgMap[nextStatus],
    link: '/account/bookings',
  })
  return next
}

export const useReviews = () => useSyncExternalStore(reviewsStore.subscribe, reviewsStore.getSnapshot, () => [])
export const addReview = (input: Omit<PropertyReview, 'id' | 'createdAt'>) => {
  const review: PropertyReview = {
    ...input,
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  }
  reviewsStore.write([review, ...reviewsStore.getSnapshot()])
  return review
}
export const deleteReview = (id: string, authorId: string) => {
  const next = reviewsStore.getSnapshot().filter((item) => item.id !== id || item.authorId !== authorId)
  reviewsStore.write(next)
  return next
}

export const useChatThreads = () => useSyncExternalStore(messagesStore.subscribe, messagesStore.getSnapshot, () => [])
export const getOrCreateThread = (propertyId: string, tenantId: string, tenantName: string): ChatThread => {
  const current = messagesStore.getSnapshot()
  const existing = current.find((thread) => thread.propertyId === propertyId && thread.tenantId === tenantId)
  if (existing) return existing
  const thread: ChatThread = {
    id: `thr-${propertyId}-${tenantId.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    propertyId,
    tenantId,
    tenantName,
    messages: [],
    unreadForTenant: 0,
    unreadForOwner: 0,
    updatedAt: new Date().toISOString(),
  }
  messagesStore.write([thread, ...current])
  return thread
}
export const sendChatMessage = (threadId: string, sender: 'tenant' | 'owner', senderName: string, text: string) => {
  const trimmed = text.trim()
  if (!trimmed) return messagesStore.getSnapshot()
  const now = new Date().toISOString()
  let targetPropertyId = ''
  const next = messagesStore.getSnapshot().map((thread) => {
    if (thread.id !== threadId) return thread
    targetPropertyId = thread.propertyId
    const message: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender,
      senderName,
      text: trimmed,
      createdAt: now,
    }
    return {
      ...thread,
      messages: [...thread.messages, message],
      unreadForTenant: sender === 'owner' ? thread.unreadForTenant + 1 : thread.unreadForTenant,
      unreadForOwner: sender === 'tenant' ? thread.unreadForOwner + 1 : thread.unreadForOwner,
      updatedAt: now,
    }
  })
  messagesStore.write(next)
  if (targetPropertyId) {
    const propertyName = resolvePropertyName(targetPropertyId)
    pushNotification({
      type: 'message',
      title: sender === 'owner' ? `New reply from ${propertyName}` : `New tenant message for ${propertyName}`,
      message: trimmed.length > 90 ? `${trimmed.slice(0, 87)}…` : trimmed,
      link: sender === 'owner' ? `/account/messages?thread=${encodeURIComponent(threadId)}` : '/host/dashboard?tab=messages',
    })
  }
  return next
}
export const markThreadRead = (threadId: string, role: 'tenant' | 'owner') => {
  const current = messagesStore.getSnapshot()
  const target = current.find((thread) => thread.id === threadId)
  if (!target) return current
  if (role === 'tenant' && target.unreadForTenant === 0) return current
  if (role === 'owner' && target.unreadForOwner === 0) return current
  const next = current.map((thread) => {
    if (thread.id !== threadId) return thread
    return role === 'tenant'
      ? { ...thread, unreadForTenant: 0 }
      : { ...thread, unreadForOwner: 0 }
  })
  return messagesStore.write(next)
}

export const getEnquiries = () => read<VisitEnquiry[]>('nearnest:enquiries', [])
export const submitEnquiry = (enquiry: NewVisitEnquiry) => {
  const next = [...getEnquiries(), { ...enquiry, id: `${enquiry.propertyId}-${Date.now()}`, status: 'New' as const, createdAt: new Date().toISOString() }]
  localStorage.setItem('nearnest:enquiries', JSON.stringify(next))
  pushNotification({
    type: 'enquiry',
    title: 'Visit enquiry sent',
    message: `Visit request for ${resolvePropertyName(enquiry.propertyId)} (${enquiry.room}) was saved in this demo.`,
    link: '/account/bookings',
  })
  return next
}
export const updateEnquiry = (index: number, patch: Partial<VisitEnquiry>) => {
  const current = getEnquiries()
  const next = current.map((enquiry, i) => i === index ? { ...enquiry, ...patch } : enquiry)
  localStorage.setItem('nearnest:enquiries', JSON.stringify(next))
  const updated = next[index]
  if (updated && (patch.contacted || patch.status === 'Contacted')) {
    pushNotification({
      type: 'enquiry',
      title: 'Owner responded to visit enquiry',
      message: `${resolvePropertyName(updated.propertyId)} marked your visit request as contacted.`,
      link: '/account/bookings',
    })
  }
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

export const DEMO_OTP_CODE = '123456'

export const loginUserWithPhone = (phone: string, role: string, fullName?: string) => {
  const digits = phone.replace(/\D/g, '').slice(-10)
  const existing = getDemoUser()
  const profile = readHostProfile()
  const id = `phone:${digits}`
  const resolvedName = fullName?.trim()
    || (existing?.mobile === digits ? existing.fullName : undefined)
    || (profile?.mobile.replace(/\D/g, '').slice(-10) === digits ? profile.fullName : undefined)
  const demoUser: DemoUser = {
    id,
    email: existing?.mobile === digits ? existing.email : '',
    role: role as UserRole,
    mobile: digits,
    ...(resolvedName ? { fullName: resolvedName } : {}),
  }
  setDemoUser(demoUser)
  return demoUser
}

export const loginUserWithGoogleDemo = (email: string, role: string, fullName?: string) => {
  return loginUser(email, role, fullName?.trim() || 'Google Demo User')
}

export const getUserDisplayLabel = (user: DemoUser | null): string => {
  if (!user) return ''
  if (user.fullName?.trim()) return user.fullName.trim()
  if (user.email) return user.email.split('@')[0]
  if (user.mobile) return `+91 ${user.mobile}`
  return 'User'
}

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

const sampleBedsListeners = new Set<() => void>()
let sampleBedsRevision = 0

const notifySampleBedsListeners = () => {
  sampleBedsRevision += 1
  sampleBedsListeners.forEach((listener) => listener())
}

const subscribeSampleBeds = (listener: () => void) => {
  sampleBedsListeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith('nearnest:beds:')) {
      sampleBedsRevision += 1
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    sampleBedsListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const useSampleBedsRevision = () => useSyncExternalStore(subscribeSampleBeds, () => sampleBedsRevision, () => 0)

export const getSamplePropertyBeds = (propertyId: string, defaultBeds: number): number => {
  const raw = localStorage.getItem(`nearnest:beds:${propertyId}`)
  if (raw === null) return defaultBeds
  const parsed = Number(raw)
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : defaultBeds
}

export const setSamplePropertyBeds = (propertyId: string, beds: number) => {
  localStorage.setItem(`nearnest:beds:${propertyId}`, String(beds))
  notifySampleBedsListeners()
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
  const profile = readHostProfile()
  const coords = LOCALITY_COORDS[property.locality] ?? { lat: 12.9716, lng: 77.5946 }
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
    country: property.country?.trim() || 'India',
    state: property.state?.trim() || 'Karnataka',
    city: property.city?.trim() || 'Bangalore',
    pinCode: property.pinCode || '',
    address: property.address || '',
    lat: coords.lat,
    lng: coords.lng,
    hostOwnerName: profile?.email.toLowerCase() === property.ownerEmail.toLowerCase() ? profile.fullName : undefined,
    isHostListing: true,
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
