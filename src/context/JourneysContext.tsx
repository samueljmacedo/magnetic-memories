import {createContext, useContext, useEffect, useState} from 'react'
import type {ReactNode} from 'react'
import {fallbackJourneys, fetchJourneys} from '@/lib/journeys.ts'
import type {Journey} from '@/lib/journeys.ts'
import {fetchTrips} from '@/lib/trips.ts'
import type {Trip} from '@/lib/trips.ts'

type JourneysState = {
    journeys: Journey[]
    trips: Trip[]
    status: 'loading' | 'ready' | 'fallback'
}

const JourneysContext = createContext<JourneysState>({journeys: [], trips: [], status: 'loading'})

export const JourneysProvider = ({children}: {children: ReactNode}) => {
    const [state, setState] = useState<JourneysState>({journeys: [], trips: [], status: 'loading'})

    useEffect(() => {
        let cancelled = false

        fetchJourneys()
            .then((journeys) => {
                if (cancelled) return
                if (journeys.length === 0) {
                    console.warn('[sanity] No published journeys found (did you press Publish in the Studio?). Showing data.ts instead.')
                    setState((current) => ({...current, journeys: fallbackJourneys, status: 'fallback'}))
                } else {
                    setState((current) => ({...current, journeys, status: 'ready'}))
                }
            })
            .catch((error: unknown) => {
                if (cancelled) return
                console.error('[sanity] Could not load journeys (check the CORS origins in sanity.io/manage). Showing data.ts instead.', error)
                setState((current) => ({...current, journeys: fallbackJourneys, status: 'fallback'}))
            })

        fetchTrips()
            .then((trips) => {
                if (!cancelled) setState((current) => ({...current, trips}))
            })
            .catch((error: unknown) => {
                if (!cancelled) console.warn('[sanity] Could not load trips. The map shows pins without paths.', error)
            })

        return () => {
            cancelled = true
        }
    }, [])

    return <JourneysContext.Provider value={state}>{children}</JourneysContext.Provider>
}

export const useJourneys = () => useContext(JourneysContext)
