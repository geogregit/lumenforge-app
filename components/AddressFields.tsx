'use client'

import { useEffect, useRef, useState } from 'react'
import { US_STATES, isValidZip } from '@/lib/address'
import { inputClass } from '@/components/ui'

type Suggestion = { description: string; placeId: string }

type Props = {
  street: string
  city: string
  state: string
  zip: string
  onChange: (next: { street: string; city: string; state: string; zip: string }) => void
}

export default function AddressFields({ street, city, state, zip, onChange }: Props) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [ready, setReady] = useState(false)
  const [zipError, setZipError] = useState('')
  const service = useRef<any>(null)
  const places = useRef<any>(null)

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY
    if (!key) return
    const attach = () => {
      const maps = window.google?.maps
      service.current = new maps.places.AutocompleteService()
      places.current = new maps.places.PlacesService(document.createElement('div'))
      setReady(true)
    }
    if (window.google?.maps?.places) {
      attach()
      return
    }
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places`
    script.async = true
    script.onload = attach
    document.head.appendChild(script)
  }, [])

  useEffect(() => {
    if (!ready || street.trim().length < 3) {
      setSuggestions([])
      return
    }
    const handle = window.setTimeout(() => {
      service.current?.getPlacePredictions(
        { input: street, componentRestrictions: { country: 'us' }, types: ['address'] },
        (predictions: any[] | null) => {
          setSuggestions((predictions || []).slice(0, 5).map((item) => ({
            description: item.description,
            placeId: item.place_id,
          })))
        }
      )
    }, 250)
    return () => window.clearTimeout(handle)
  }, [street, ready])

  function choose(item: Suggestion) {
    setSuggestions([])
    places.current?.getDetails({ placeId: item.placeId, fields: ['address_components'] }, (place: any) => {
      const parts = place?.address_components || []
      const find = (...types: string[]) => parts.find((part: any) => types.some((type) => part.types.includes(type)))
      const number = find('street_number')?.long_name || ''
      const road = find('route')?.long_name || ''
      const nextStreet = [number, road].filter(Boolean).join(' ') || street
      const nextCity = find('locality', 'postal_town', 'sublocality')?.long_name || city
      const nextState = find('administrative_area_level_1')?.short_name || state
      const nextZip = find('postal_code')?.long_name || zip
      onChange({ street: nextStreet, city: nextCity, state: nextState, zip: nextZip })
      setZipError(nextZip && !isValidZip(nextZip) ? 'Use a 5-digit ZIP, or ZIP+4.' : '')
    })
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <input
          value={street}
          onChange={(e) => onChange({ street: e.target.value, city, state, zip })}
          placeholder="Street address"
          className={inputClass}
          autoComplete="off"
        />
        {suggestions.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border bg-[rgba(8,18,34,0.82)] shadow-lg">
            {suggestions.map((item) => (
              <li key={item.placeId}>
                <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-[rgba(34,211,238,0.14)]" onClick={() => choose(item)}>
                  {item.description}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
        <input className={`${inputClass} sm:col-span-2`} placeholder="City" aria-label="City" value={city} onChange={(e) => onChange({ street, city: e.target.value, state, zip })} />
        <select className={inputClass} aria-label="State" value={state} onChange={(e) => onChange({ street, city, state: e.target.value, zip })}>
          <option value="">State</option>
          {US_STATES.map((code) => <option key={code} value={code}>{code}</option>)}
        </select>
        <input
          className={`${inputClass} sm:col-span-2`}
          placeholder="ZIP code"
          value={zip}
          inputMode="numeric"
          onChange={(e) => {
            const next = e.target.value
            onChange({ street, city, state, zip: next })
            setZipError(next && !isValidZip(next) ? 'Use a 5-digit ZIP, or ZIP+4.' : '')
          }}
        />
      </div>
      {zipError && <p className="text-sm text-red-600">{zipError}</p>}
      {!process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY && (
        <p className="text-xs text-[#8ba7c7]">Address suggestions appear when the maps key is configured. You can still type the address.</p>
      )}
    </div>
  )
}

declare global {
  interface Window {
    google?: any
  }
}
