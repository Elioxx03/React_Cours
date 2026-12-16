// La géolocalisation du navigateur, dans un hook.
// Rien ne démarre avant `start()` : demander la position déclenche une invite de permission,
// et une invite non sollicitée est refusée la plupart du temps.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { GeoPosition } from '../../../shared/src/protocol.ts'

export type GeoStatus = 'idle' | 'asking' | 'watching' | 'denied' | 'unavailable' | 'error'

export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>('idle')
  const [position, setPosition] = useState<GeoPosition | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const watchId = useRef<number | null>(null)

  // ACTIVITÉ S10 (25 min) :
  //   stop  : clearWatch si un suivi est en cours, watchId.current = null, status 'idle'.
  //   start : si navigator.geolocation n'existe pas → 'unavailable' + message.
  //           sinon status 'asking', puis watchPosition(onSuccess, onError, options) :
  //             onSuccess({ coords }) → status 'watching', message null, position { lat, lon, accuracy }
  //             onError(error)        → 'denied' si error.code === error.PERMISSION_DENIED, sinon 'error' ; message = error.message
  //             options : { enableHighAccuracy: false, maximumAge: 10_000, timeout: 15_000 }
  //   Et un effet qui appelle stop() au démontage (sinon le GPS reste sollicité).
  const stop = useCallback((): void => {
  if (watchId.current !== null) {
    navigator.geolocation.clearWatch(watchId.current)
    watchId.current = null
  }

  setStatus('idle')
}, [])

const start = useCallback((): void => {
  if (navigator.geolocation == null) {
    setStatus('unavailable')
    setMessage('Géolocalisation indisponible')
    return
  }

  setStatus('asking')

  const onSuccess = ({ coords }: GeolocationPosition) => {
    setStatus('watching')
    setMessage(null)

    setPosition({
      lat: coords.latitude,
      lon: coords.longitude,
      accuracy: coords.accuracy
    })
  }

  const onError = (error: GeolocationPositionError) => {
    if (error.code === error.PERMISSION_DENIED) {
      setStatus('denied')
    } else {
      setStatus('error')
    }

    setMessage(error.message)
  }

  watchId.current = navigator.geolocation.watchPosition(
    onSuccess,
    onError,
    {
      enableHighAccuracy: false,
      maximumAge: 10_000,
      timeout: 15_000
    }
  )
}, [])




useEffect(() => () => stop(), [stop])

return { status, position, message, start, stop }

}