import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, MapPin, X } from 'lucide-react'
import { formatMoney, REFERENCE_LANDMARKS, type Property } from '../data'
import { useCurrency } from '../services'
import { formatDistanceKm, haversineKm } from '../utils/geo'

export type MapReferencePoint = {
  id: string
  name: string
  lat: number
  lng: number
  isUserLocation?: boolean
}

const DEFAULT_CENTER: [number, number] = [12.9352, 77.66]

function makePriceIcon(label: string, active: boolean) {
  const el = document.createElement('div')
  el.className = `nn-map-price-pin${active ? ' active' : ''}`
  el.textContent = label
  return L.divIcon({
    className: 'nn-map-icon-wrap',
    html: el,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -14],
  })
}

function makeRefIcon(label: string, isUser: boolean) {
  const el = document.createElement('div')
  el.className = `nn-map-ref-pin${isUser ? ' user' : ''}`
  el.title = label
  return L.divIcon({
    className: 'nn-map-icon-wrap',
    html: el,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -10],
  })
}

export function InteractiveMap({
  items,
  height = 380,
  single = false,
  showControls = true,
  referencePoint,
  onReferenceChange,
  ariaLabel = 'Interactive PG map',
}: {
  items: Property[]
  height?: number
  single?: boolean
  showControls?: boolean
  referencePoint?: MapReferencePoint | null
  onReferenceChange?: (point: MapReferencePoint | null) => void
  ariaLabel?: string
}) {
  const navigate = useNavigate()
  const currency = useCurrency()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const [internalRef, setInternalRef] = useState<MapReferencePoint | null>(null)
  const [geoStatus, setGeoStatus] = useState('')
  const [locating, setLocating] = useState(false)

  const activeRef = onReferenceChange ? (referencePoint ?? null) : internalRef
  const setActiveRef = (point: MapReferencePoint | null) => {
    setGeoStatus('')
    if (onReferenceChange) onReferenceChange(point)
    else setInternalRef(point)
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: 12,
      scrollWheelZoom: false,
      zoomControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => map.invalidateSize())
      : null
    observer?.observe(container)

    return () => {
      observer?.disconnect()
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()
    const coords: [number, number][] = []

    if (activeRef) {
      coords.push([activeRef.lat, activeRef.lng])
      const refMarker = L.marker([activeRef.lat, activeRef.lng], {
        icon: makeRefIcon(activeRef.name, Boolean(activeRef.isUserLocation)),
        zIndexOffset: 500,
      })
      const refPopup = document.createElement('div')
      refPopup.className = 'nn-map-popup'
      const refTitle = document.createElement('strong')
      refTitle.textContent = activeRef.name
      refPopup.appendChild(refTitle)
      const refSub = document.createElement('p')
      refSub.textContent = activeRef.isUserLocation ? 'Your current location (reference)' : 'Reference landmark for distance'
      refPopup.appendChild(refSub)
      refMarker.bindPopup(refPopup)
      refMarker.addTo(layer)
    }

    items.forEach((property) => {
      coords.push([property.lat, property.lng])
      const distKm = activeRef ? haversineKm(activeRef.lat, activeRef.lng, property.lat, property.lng) : null
      const marker = L.marker([property.lat, property.lng], {
        icon: makePriceIcon(formatMoney(property.rent, currency), single),
        title: `${property.name} — ${formatMoney(property.rent, currency)}/mo`,
      })

      const popupEl = document.createElement('div')
      popupEl.className = 'nn-map-popup'

      const title = document.createElement('strong')
      title.textContent = property.name
      popupEl.appendChild(title)

      const meta = document.createElement('p')
      meta.textContent = `${property.locality}, ${property.city} · ${property.room}`
      popupEl.appendChild(meta)

      const price = document.createElement('p')
      price.className = 'nn-map-popup-price'
      price.textContent = `${formatMoney(property.rent, currency)} / month · ${property.beds} beds left`
      popupEl.appendChild(price)

      if (distKm !== null) {
        const dist = document.createElement('p')
        dist.className = 'nn-map-popup-dist'
        dist.textContent = `${formatDistanceKm(distKm)} from ${activeRef?.name ?? 'reference'}`
        popupEl.appendChild(dist)
      }

      if (!single) {
        const viewBtn = document.createElement('button')
        viewBtn.type = 'button'
        viewBtn.className = 'nn-map-popup-btn'
        viewBtn.textContent = 'View details'
        viewBtn.addEventListener('click', () => {
          navigate(`/pg/${property.id}`)
        })
        popupEl.appendChild(viewBtn)
      }

      marker.bindPopup(popupEl, { maxWidth: 220, autoPanPaddingTopLeft: [48, 16], autoPanPaddingBottomRight: [16, 16] })
      marker.addTo(layer)
    })

    if (coords.length === 1) {
      map.setView(coords[0], single ? 15 : 14, { animate: false })
    } else if (coords.length > 1) {
      map.fitBounds(L.latLngBounds(coords), { padding: [42, 42], maxZoom: 15, animate: false })
    } else {
      map.setView(DEFAULT_CENTER, 12, { animate: false })
    }
  }, [items, currency, single, activeRef, navigate])

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported in this browser. Pick a landmark instead.')
      return
    }
    setLocating(true)
    setGeoStatus('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        setActiveRef({
          id: 'user-location',
          name: 'My location',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          isUserLocation: true,
        })
      },
      () => {
        setLocating(false)
        setGeoStatus('Location permission unavailable. Select a Bangalore landmark instead.')
      },
      { enableHighAccuracy: false, timeout: 6000 },
    )
  }

  return (
    <div className="nn-map-wrap">
      {showControls && (
        <div className="nn-map-toolbar">
          <div className="nn-map-ref-control">
            <MapPin size={14} aria-hidden="true" />
            <select
              aria-label="Choose reference landmark for distance"
              value={activeRef && !activeRef.isUserLocation ? activeRef.id : ''}
              onChange={(event) => {
                const landmark = REFERENCE_LANDMARKS.find((item) => item.id === event.target.value)
                setActiveRef(landmark ? { ...landmark } : null)
              }}
            >
              <option value="">Distance from landmark…</option>
              {REFERENCE_LANDMARKS.map((landmark) => (
                <option key={landmark.id} value={landmark.id}>{landmark.name}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="nn-map-locate-btn"
            onClick={useMyLocation}
            disabled={locating}
          >
            <Crosshair size={14} aria-hidden="true" />
            <span>{locating ? 'Locating…' : 'Use my location'}</span>
          </button>
          {activeRef && (
            <button
              type="button"
              className="nn-map-clear-btn"
              aria-label="Clear distance reference"
              onClick={() => setActiveRef(null)}
            >
              <X size={13} aria-hidden="true" /> Clear
            </button>
          )}
        </div>
      )}
      {geoStatus && <p className="nn-map-status" role="status">{geoStatus}</p>}
      <div
        ref={containerRef}
        className="nn-leaflet-canvas"
        style={{ height: `${height}px` }}
        role="region"
        aria-label={ariaLabel}
      />
      <p className="nn-map-caption">
        {items.length} {items.length === 1 ? 'stay' : 'stays'} mapped
        {activeRef ? ` · Showing distance from ${activeRef.name}` : ' · Select a landmark to calculate distances'}
      </p>
    </div>
  )
}
