import type { Property } from '../data'

export type DuplicateWarning = {
  code: 'duplicate-name' | 'similar-name' | 'duplicate-address' | 'duplicate-photo' | 'similar-photo' | 'duplicate-rent-area' | 'rent-outlier'
  severity: 'high' | 'medium'
  title: string
  detail: string
  matchedName?: string
}

export type DuplicateCheckCandidate = {
  id?: string
  name: string
  address: string
  locality: string
  pinCode: string
  rents: number[]
  photos: string[]
}

export type ExistingListingRef = {
  id: string
  name: string
  address: string
  locality: string
  pinCode: string
  rents: number[]
  photos: string[]
}

const STOP_WORDS = new Set(['pg', 'hostel', 'stay', 'stays', 'residency', 'living', 'home', 'house', 'coliving', 'co', 'the', 'for', 'boys', 'girls', 'unisex', 'in', 'near'])

export function normalizeListingText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
}

function meaningfulTokens(value: string): Set<string> {
  const words = normalizeListingText(value).split(' ').filter((word) => word.length > 1 && !STOP_WORDS.has(word))
  return new Set(words)
}

export function tokenJaccardSimilarity(a: string, b: string): number {
  const setA = meaningfulTokens(a)
  const setB = meaningfulTokens(b)
  if (setA.size === 0 || setB.size === 0) return 0
  let intersection = 0
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1
  })
  const union = setA.size + setB.size - intersection
  return union === 0 ? 0 : intersection / union
}

export async function hashImageString(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input)
      const digest = await crypto.subtle.digest('SHA-256', data)
      return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('')
    }
  } catch {
    // Fall back to deterministic FNV-1a hash below.
  }
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `fnv-${(hash >>> 0).toString(16)}-${input.length}`
}

export function computeImageAHash(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve(null)
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const size = 8
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }
        ctx.drawImage(img, 0, 0, size, size)
        const pixels = ctx.getImageData(0, 0, size, size).data
        const grays: number[] = []
        for (let i = 0; i < pixels.length; i += 4) {
          grays.push(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2])
        }
        const avg = grays.reduce((sum, v) => sum + v, 0) / grays.length
        resolve(grays.map((v) => (v >= avg ? '1' : '0')).join(''))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY
  let dist = 0
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) dist += 1
  }
  return dist
}

export function samplePropertiesToRefs(items: Property[]): ExistingListingRef[] {
  return items.map((property) => ({
    id: property.id,
    name: property.name,
    address: property.address,
    locality: property.locality,
    pinCode: property.pinCode,
    rents: [property.rent],
    photos: property.images,
  }))
}

function median(values: number[]): number | null {
  const valid = values.filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b)
  if (valid.length === 0) return null
  const mid = Math.floor(valid.length / 2)
  return valid.length % 2 === 0 ? (valid[mid - 1] + valid[mid]) / 2 : valid[mid]
}

export function checkDuplicateListingSync(
  candidate: DuplicateCheckCandidate,
  existing: ExistingListingRef[],
): DuplicateWarning[] {
  const warnings: DuplicateWarning[] = []
  const others = existing.filter((item) => item.id !== candidate.id)

  const candNameNorm = normalizeListingText(candidate.name)
  if (candNameNorm.length >= 2) {
    for (const item of others) {
      const otherNorm = normalizeListingText(item.name)
      if (!otherNorm) continue
      if (candNameNorm === otherNorm) {
        warnings.push({
          code: 'duplicate-name',
          severity: 'high',
          title: 'Duplicate property name',
          detail: `"${candidate.name.trim()}" matches existing listing "${item.name}".`,
          matchedName: item.name,
        })
        break
      }
      const similarity = tokenJaccardSimilarity(candidate.name, item.name)
      if (similarity >= 0.75) {
        warnings.push({
          code: 'similar-name',
          severity: 'medium',
          title: 'Very similar property name',
          detail: `"${candidate.name.trim()}" closely resembles existing listing "${item.name}".`,
          matchedName: item.name,
        })
        break
      }
    }
  }

  const candAddrNorm = normalizeListingText(candidate.address)
  if (candAddrNorm.length >= 6 && /^\d{6}$/.test(candidate.pinCode)) {
    const matched = others.find(
      (item) => item.pinCode === candidate.pinCode && normalizeListingText(item.address) === candAddrNorm,
    )
    if (matched) {
      warnings.push({
        code: 'duplicate-address',
        severity: 'high',
        title: 'Duplicate address and PIN code',
        detail: `This street address and PIN (${candidate.pinCode}) are already listed under "${matched.name}".`,
        matchedName: matched.name,
      })
    }
  }

  const candLocalityNorm = normalizeListingText(candidate.locality)
  const candRents = candidate.rents.filter((n) => Number.isFinite(n) && n > 0)
  if (candLocalityNorm && candRents.length > 0) {
    const sameAreaRentMatch = others.find(
      (item) => normalizeListingText(item.locality) === candLocalityNorm && item.rents.some((r) => candRents.includes(r)),
    )
    if (sameAreaRentMatch) {
      const matchedRent = candRents.find((r) => sameAreaRentMatch.rents.includes(r))
      warnings.push({
        code: 'duplicate-rent-area',
        severity: 'medium',
        title: 'Identical rent in same locality',
        detail: `Same monthly rent (₹${new Intl.NumberFormat('en-IN').format(matchedRent ?? 0)}) is already used in ${candidate.locality} by "${sameAreaRentMatch.name}".`,
        matchedName: sameAreaRentMatch.name,
      })
    }

    const localityRents = others
      .filter((item) => normalizeListingText(item.locality) === candLocalityNorm)
      .flatMap((item) => item.rents)
    const referenceRents = localityRents.length > 0 ? localityRents : others.flatMap((item) => item.rents)
    const med = median(referenceRents)
    if (med) {
      const minRent = Math.min(...candRents)
      const maxRent = Math.max(...candRents)
      if (minRent < med * 0.4) {
        warnings.push({
          code: 'rent-outlier',
          severity: 'high',
          title: 'Unusually low rent alert',
          detail: `₹${new Intl.NumberFormat('en-IN').format(minRent)}/mo is below 40% of typical rent (₹${new Intl.NumberFormat('en-IN').format(Math.round(med))}) for this area. Verify to avoid fake/typo pricing.`,
        })
      } else if (maxRent > med * 3) {
        warnings.push({
          code: 'rent-outlier',
          severity: 'medium',
          title: 'Unusually high rent alert',
          detail: `₹${new Intl.NumberFormat('en-IN').format(maxRent)}/mo is over 3x the typical rent (₹${new Intl.NumberFormat('en-IN').format(Math.round(med))}) for this area.`,
        })
      }
    }
  }

  return warnings
}

export async function checkDuplicatePhotos(
  photos: string[],
  existing: ExistingListingRef[],
  excludeId?: string,
): Promise<DuplicateWarning[]> {
  if (photos.length === 0) return []
  const warnings: DuplicateWarning[] = []
  const others = existing.filter((item) => item.id !== excludeId)

  const seenExact = new Map<string, number>()
  const candidateHashes = await Promise.all(photos.map((photo) => hashImageString(photo)))
  for (let i = 0; i < candidateHashes.length; i += 1) {
    const hash = candidateHashes[i]
    const prevIdx = seenExact.get(hash)
    if (prevIdx !== undefined) {
      warnings.push({
        code: 'duplicate-photo',
        severity: 'high',
        title: 'Duplicate photo uploaded',
        detail: `Photo ${i + 1} is identical to Photo ${prevIdx + 1} in this listing.`,
      })
      break
    }
    seenExact.set(hash, i)
  }

  const candAHashes = await Promise.all(photos.map((photo) => computeImageAHash(photo)))
  let matchedOther = false
  for (const item of others) {
    if (matchedOther) break
    if (item.photos.length === 0) continue
    const otherHashes = await Promise.all(item.photos.map((photo) => hashImageString(photo)))
    for (let i = 0; i < candidateHashes.length; i += 1) {
      if (otherHashes.includes(candidateHashes[i])) {
        warnings.push({
          code: 'duplicate-photo',
          severity: 'high',
          title: 'Photo already used on another listing',
          detail: `Photo ${i + 1} matches an image already used by "${item.name}".`,
          matchedName: item.name,
        })
        matchedOther = true
        break
      }
    }
    if (matchedOther) break

    const otherAHashes = await Promise.all(item.photos.slice(0, 4).map((photo) => computeImageAHash(photo)))
    for (let i = 0; i < candAHashes.length; i += 1) {
      const ca = candAHashes[i]
      if (!ca) continue
      const similar = otherAHashes.some((oa) => oa && hammingDistance(ca, oa) <= 6)
      if (similar) {
        warnings.push({
          code: 'similar-photo',
          severity: 'high',
          title: 'Visually similar photo detected',
          detail: `Photo ${i + 1} looks very similar to a photo on existing listing "${item.name}".`,
          matchedName: item.name,
        })
        matchedOther = true
        break
      }
    }
  }

  return warnings
}
