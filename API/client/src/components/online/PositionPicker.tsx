// Partager sa position : la vraie (géolocalisation) ou une ville simulée.
// La simulation n'est pas un contournement : en salle, tout le monde est au même endroit,
// et une page en http:// (hors localhost) n'a pas accès à la géolocalisation.

import { useEffect, useState } from 'react'
import type { GeoPosition } from '../../../../shared/src/protocol.ts'
import { useGeolocation } from '../../hooks/useGeolocation.ts'

export const CITIES: Readonly<Record<string, GeoPosition>> = {
  Vichy: { lat: 46.1275, lon: 3.4258, accuracy: 500 },
  'Clermont-Ferrand': { lat: 45.7772, lon: 3.087, accuracy: 500 },
  Lyon: { lat: 45.764, lon: 4.8357, accuracy: 500 },
  Paris: { lat: 48.8566, lon: 2.3522, accuracy: 500 },
  Montréal: { lat: 45.5017, lon: -73.5673, accuracy: 500 },
}

type Props = { readonly onPosition: (position: GeoPosition) => void }

export function PositionPicker({ onPosition }: Props) {
  const geo = useGeolocation()
  const [city, setCity] = useState('')

  // Chaque nouvelle position réelle est publiée.
  useEffect(() => {
    if (geo.position !== null) onPosition(geo.position)
  }, [geo.position, onPosition])

  const simulate = (name: string): void => {
    setCity(name)
    const position = CITIES[name]
    if (position !== undefined) {
      geo.stop()
      onPosition(position)
    }
  }

  return (
    <div className="row">
      <button type="button" onClick={geo.status === 'watching' ? geo.stop : geo.start} disabled={geo.status === 'asking'}>
        {geo.status === 'watching' ? 'Arrêter le partage' : 'Partager ma position'}
      </button>
      <span className="muted">ou</span>
      <select value={city} onChange={(e) => simulate(e.target.value)} aria-label="Ville simulée">
        <option value="">ville simulée…</option>
        {Object.keys(CITIES).map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      {geo.status === 'watching' && geo.position !== null && (
        <span className="muted">≈ {Math.round(geo.position.accuracy)} m</span>
      )}
      {geo.message !== null && <span className="error">{geo.message}</span>}
    </div>
  )
}
