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
export const loginUser = (email: string, role: string) => {
  const existing = getDemoUser()
  const demoUser: DemoUser = { id: existing?.email === email ? existing.id : email, email, role: role as UserRole, ...(existing?.email === email ? { fullName: existing.fullName, mobile: existing.mobile } : {}) }
  localStorage.setItem('nearnest:demo-user', JSON.stringify(demoUser))
  return demoUser
}
export const registerUser = loginUser

export const getDemoUser = () => read<DemoUser | null>('nearnest:demo-user', null)
export const setDemoUser = (user: DemoUser) => localStorage.setItem('nearnest:demo-user', JSON.stringify(user))
export const logoutDemoUser = () => localStorage.removeItem('nearnest:demo-user')
export const readHostProfile = (): HostProfile | null => read<HostProfile | null>('nearnest:host-profile', null)
export const saveHostProfile = (profile: HostProfile) => localStorage.setItem('nearnest:host-profile', JSON.stringify(profile))
export const getHostProperties = () => read<HostProperty[]>('nearnest:host-properties', [])
export const getHostPropertiesForOwner = (ownerId: string) => getHostProperties().filter((property) => property.ownerId === ownerId)
export const saveHostProperty = (property: HostProperty) => {
  const current = getHostProperties()
  const exists = current.some((item) => item.id === property.id && item.ownerId === property.ownerId)
  const next = exists ? current.map((item) => item.id === property.id && item.ownerId === property.ownerId ? property : item) : [...current, property]
  localStorage.setItem('nearnest:host-properties', JSON.stringify(next))
  return property
}
export const updateHostProperty = (id: string, ownerId: string, patch: Partial<HostProperty>) => {
  const current = getHostProperties()
  const target = current.find((item) => item.id === id && item.ownerId === ownerId)
  if (!target) return null
  const updated = { ...target, ...patch, updatedAt: new Date().toISOString() }
  localStorage.setItem('nearnest:host-properties', JSON.stringify(current.map((item) => item.id === id && item.ownerId === ownerId ? updated : item)))
  return updated
}
export const deleteHostProperty = (id: string, ownerId: string) => {
  const next = getHostProperties().filter((item) => item.id !== id || item.ownerId !== ownerId)
  localStorage.setItem('nearnest:host-properties', JSON.stringify(next))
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
