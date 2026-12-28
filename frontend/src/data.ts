export type Property = {
  id: string; name: string; locality: string; nearby: string; room: string; gender: string;
  rent: number; deposit: number; distance: number; availability: string; amenities: string[];
  image: string; images: string[]; description: string; beds: number; food: boolean;
  country: string; state: string; city: string; pinCode: string; address: string;
  lat: number; lng: number;
  hostOwnerName?: string;
  isHostListing?: boolean;
}

export const EXPLORE_AMENITIES = [
  'Wi-Fi', 'AC', 'Laundry', 'Housekeeping', 'CCTV', 'Parking', 'Power backup', 'Gym', 'Refrigerator',
]

export const LOCALITY_COORDS: Record<string, { lat: number; lng: number }> = {
  'Whitefield': { lat: 12.9698, lng: 77.7499 },
  'Koramangala': { lat: 12.9352, lng: 77.6245 },
  'Indiranagar': { lat: 12.9784, lng: 77.6408 },
  'HSR Layout': { lat: 12.9116, lng: 77.6389 },
  'Electronic City': { lat: 12.8452, lng: 77.6602 },
}

export type ReferenceLandmark = { id: string; name: string; lat: number; lng: number }

export const REFERENCE_LANDMARKS: ReferenceLandmark[] = [
  { id: 'itpl', name: 'ITPL, Whitefield', lat: 12.9854, lng: 77.7367 },
  { id: 'christ', name: 'Christ University, Koramangala', lat: 12.9344, lng: 77.6062 },
  { id: 'indiranagar-metro', name: 'Indiranagar Metro', lat: 12.9783, lng: 77.6386 },
  { id: 'agara-lake', name: 'Agara Lake, HSR Layout', lat: 12.9222, lng: 77.6416 },
  { id: 'infosys-ecity', name: 'Infosys, Electronic City', lat: 12.8482, lng: 77.6634 },
]

const propertyPhotos = {
  urbanNest: {
    cover: '/images/properties/urban-nest-cover.webp',
    gallery: [
      '/images/properties/urban-nest-gallery-2.webp',
      '/images/properties/urban-nest-gallery-3.webp',
      '/images/properties/urban-nest-gallery-4.webp',
    ],
  },
  greenpark: {
    cover: '/images/properties/greenpark-cover.webp',
    gallery: [
      '/images/properties/greenpark-gallery-2.webp',
      '/images/properties/greenpark-gallery-3.webp',
      '/images/properties/greenpark-gallery-4.webp',
    ],
  },
  banyanHouse: {
    cover: '/images/properties/banyan-house-cover.webp',
    gallery: [
      '/images/properties/banyan-house-gallery-2.webp',
      '/images/properties/banyan-house-gallery-3.webp',
      '/images/properties/banyan-house-gallery-4.webp',
    ],
  },
  mapleCourt: {
    cover: '/images/properties/maple-court-cover.webp',
    gallery: [
      '/images/properties/maple-court-gallery-2.webp',
      '/images/properties/maple-court-gallery-3.webp',
      '/images/properties/maple-court-gallery-4.webp',
    ],
  },
  cedarStays: {
    cover: '/images/properties/cedar-stays-cover.webp',
    gallery: [
      '/images/properties/cedar-stays-gallery-2.webp',
      '/images/properties/cedar-stays-gallery-3.webp',
      '/images/properties/cedar-stays-gallery-4.webp',
    ],
  },
  willowLiving: {
    cover: '/images/properties/willow-living-cover.webp',
    gallery: [
      '/images/properties/willow-living-gallery-2.webp',
      '/images/properties/willow-living-gallery-3.webp',
      '/images/properties/willow-living-gallery-4.webp',
    ],
  },
}

export const properties: Property[] = [
  { id:'urban-nest-whitefield', name:'Urban Nest PG', locality:'Whitefield', nearby:'ITPL', room:'Double Sharing', gender:'Boys PG', rent:8500, deposit:17000, distance:.5, availability:'Available', amenities:['Wi-Fi','Food','Laundry','AC'], image:propertyPhotos.urbanNest.cover, images:[propertyPhotos.urbanNest.cover,...propertyPhotos.urbanNest.gallery], description:'Comfortable managed accommodation in Whitefield, close to ITPL and everyday essentials.', beds:4, food:true, country:'India', state:'Karnataka', city:'Bangalore', pinCode:'560066', address:'42 ITPL Main Road, Brookefield', lat:12.9822, lng:77.7398 },
  { id:'greenpark-residency-koramangala', name:'GreenPark Residency', locality:'Koramangala', nearby:'Christ University', room:'Single Sharing', gender:'Unisex PG', rent:13500, deposit:25000, distance:.6, availability:'3 beds left', amenities:['Wi-Fi','Food','Housekeeping','AC'], image:propertyPhotos.greenpark.cover, images:[propertyPhotos.greenpark.cover,...propertyPhotos.greenpark.gallery], description:'A bright, thoughtfully arranged stay in Koramangala with easy access to local transit.', beds:3, food:true, country:'India', state:'Karnataka', city:'Bangalore', pinCode:'560034', address:'18 4th Block, 80 Feet Road', lat:12.9369, lng:77.6147 },
  { id:'banyan-house-indiranagar', name:'Banyan House', locality:'Indiranagar', nearby:'Metro', room:'Double Sharing', gender:'Girls PG', rent:14800, deposit:28000, distance:.4, availability:'Available', amenities:['AC','Wi-Fi','Laundry','Balcony'], image:propertyPhotos.banyanHouse.cover, images:[propertyPhotos.banyanHouse.cover,...propertyPhotos.banyanHouse.gallery], description:'A welcoming shared home with comfortable common spaces in Indiranagar.', beds:5, food:false, country:'India', state:'Karnataka', city:'Bangalore', pinCode:'560038', address:'104 12th Main Road, HAL 2nd Stage', lat:12.9763, lng:77.6413 },
  { id:'maple-court-hsr', name:'Maple Court', locality:'HSR Layout', nearby:'Agara Lake', room:'Private Room', gender:'Unisex PG', rent:15200, deposit:30000, distance:.9, availability:'From Jan 1', amenities:['Study Desk','Attached Bath','Wi-Fi'], image:propertyPhotos.mapleCourt.cover, images:[propertyPhotos.mapleCourt.cover,...propertyPhotos.mapleCourt.gallery], description:'Private room accommodation close to Agara Lake and HSR Layout amenities.', beds:2, food:false, country:'India', state:'Karnataka', city:'Bangalore', pinCode:'560102', address:'27 27th Main Road, Sector 1', lat:12.9158, lng:77.6442 },
  { id:'cedar-stays-whitefield', name:'Cedar Stays ITPL', locality:'Whitefield', nearby:'ITPL', room:'Triple Sharing', gender:'Boys PG', rent:9800, deposit:18000, distance:.8, availability:'Available', amenities:['Wi-Fi','Food','Laundry'], image:propertyPhotos.cedarStays.cover, images:[propertyPhotos.cedarStays.cover,...propertyPhotos.cedarStays.gallery], description:'Shared rooms and convenient everyday facilities near ITPL.', beds:6, food:true, country:'India', state:'Karnataka', city:'Bangalore', pinCode:'560066', address:'9 Pattandur Agrahara Main Road', lat:12.9635, lng:77.7525 },
  { id:'willow-living-ecity', name:'Willow Living', locality:'Electronic City', nearby:'Infosys', room:'Double Sharing', gender:'Girls PG', rent:7800, deposit:15000, distance:.7, availability:'Available', amenities:['Wi-Fi','Food','Housekeeping'], image:propertyPhotos.willowLiving.cover, images:[propertyPhotos.willowLiving.cover,...propertyPhotos.willowLiving.gallery], description:'A practical shared stay close to Electronic City workplaces.', beds:8, food:true, country:'India', state:'Karnataka', city:'Bangalore', pinCode:'560100', address:'15 Neeladri Road, Phase 1', lat:12.8458, lng:77.6561 },
]

export type CategoryItem = {
  id: string
  name: string
  icon: string
  room?: string
  gender?: string
  exploreUrl: string
}

export const HOME_CATEGORIES: CategoryItem[] = [
  { id: 'all', name: 'All PGs', icon: 'apps', exploreUrl: '/explore' },
  { id: 'single', name: 'Single Sharing', icon: 'single_bed', room: 'Single Sharing', exploreUrl: '/explore?room=Single%20Sharing' },
  { id: 'double', name: 'Double Sharing', icon: 'king_bed', room: 'Double Sharing', exploreUrl: '/explore?room=Double%20Sharing' },
  { id: 'triple', name: 'Triple Sharing', icon: 'groups', room: 'Triple Sharing', exploreUrl: '/explore?room=Triple%20Sharing' },
  { id: 'girls', name: 'Girls PG', icon: 'female', gender: 'Girls PG', exploreUrl: '/explore?gender=Girls%20PG' },
  { id: 'boys', name: 'Boys PG', icon: 'male', gender: 'Boys PG', exploreUrl: '/explore?gender=Boys%20PG' },
  { id: 'coliving', name: 'Co-living', icon: 'apartment', gender: 'Unisex PG', exploreUrl: '/explore?gender=Unisex%20PG' },
]

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP'

export type CurrencyConfig = {
  code: CurrencyCode
  symbol: string
  label: string
  locale: string
  /** Indicative demo conversion rate from 1 INR. Replace with live FX API when backend is ready. */
  rateFromINR: number
  decimals: number
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', label: 'INR (₹)', locale: 'en-IN', rateFromINR: 1, decimals: 0 },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', locale: 'en-US', rateFromINR: 0.012, decimals: 0 },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', locale: 'en-IE', rateFromINR: 0.011, decimals: 0 },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', locale: 'en-GB', rateFromINR: 0.0094, decimals: 0 },
}

export const CURRENCY_LIST: CurrencyConfig[] = [CURRENCIES.INR, CURRENCIES.USD, CURRENCIES.EUR, CURRENCIES.GBP]

export const convertFromINR = (amountINR: number, currency: CurrencyCode): number => {
  const cfg = CURRENCIES[currency]
  return Math.round(amountINR * cfg.rateFromINR)
}

export const convertToINR = (amount: number, currency: CurrencyCode): number => {
  const cfg = CURRENCIES[currency]
  if (!cfg.rateFromINR) return amount
  return Math.round(amount / cfg.rateFromINR)
}

export const formatMoney = (amountINR: number, currency: CurrencyCode = 'INR'): string => {
  const cfg = CURRENCIES[currency]
  const converted = currency === 'INR' ? Math.round(amountINR) : Math.round(amountINR * cfg.rateFromINR)
  return `${cfg.symbol}${new Intl.NumberFormat(cfg.locale, { maximumFractionDigits: cfg.decimals }).format(converted)}`
}

export const formatINR = (amount: number) => formatMoney(amount, 'INR')
export const getSavedIds = (): string[] => { try { return JSON.parse(localStorage.getItem('nearnest:saved') || '[]') as string[] } catch { return [] } }
export const saveIds = (ids: string[]) => localStorage.setItem('nearnest:saved', JSON.stringify(ids))
export const getProperty = (id?: string) => properties.find((property) => property.id === id) ?? properties[0]
export const findSampleProperty = (id?: string): Property | undefined => properties.find((property) => property.id === id)
