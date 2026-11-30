import {sanity} from '@/lib/sanity.ts'
import {getYear} from '@/utils/format.ts'
import {type Localized, toLocalized} from '@/utils/localized.ts'

export type TravelMode = 'flight' | 'car' | 'train' | 'bus' | 'boat'

export type TripStop = {
    key: string
    name: string
    country: string
    lat: number
    lng: number
    journeyId?: string
    travelMode?: TravelMode
}

export type Trip = {
    id: string
    title: Localized
    color: string
    year: string
    startDate: string
    stops: TripStop[]
}

type SanityTrip = {
    id: string
    title: unknown
    color: string | null
    stops: {
        _key: string
        travelMode: TravelMode | null
        ref: {
            _id: string
            _type: 'journey' | 'place'
            name: string | null
            country: string | null
            startDate: string | null
            lat: number | null
            lng: number | null
        } | null
    }[] | null
}

const TRIPS_QUERY = `*[_type == "trip" && count(stops) >= 2]{
    "id": _id,
    title,
    color,
    "stops": stops[]{
        _key,
        travelMode,
        "ref": place->{
            _id, _type,
            "name": coalesce(city, name),
            country,
            startDate,
            "lat": location.lat,
            "lng": location.lng
        }
    }
}`

const FALLBACK_COLOR = '#B5573B'

const fromSanity = (doc: SanityTrip): Trip | undefined => {
    const valid = (doc.stops ?? []).filter((stop) =>
        stop.ref && typeof stop.ref.lat === 'number' && typeof stop.ref.lng === 'number')
    const stops: TripStop[] = valid.map((stop) => ({
        key: stop._key,
        name: stop.ref!.name ?? '',
        country: stop.ref!.country ?? '',
        lat: stop.ref!.lat!,
        lng: stop.ref!.lng!,
        journeyId: stop.ref!._type === 'journey' ? stop.ref!._id : undefined,
        travelMode: stop.travelMode ?? undefined,
    }))
    const startDate = valid.find((stop) => stop.ref!._type === 'journey' && stop.ref!.startDate)?.ref!.startDate
    if (stops.length < 2 || !startDate) return undefined
    return {
        id: doc.id,
        title: toLocalized(doc.title),
        color: doc.color ?? FALLBACK_COLOR,
        year: getYear(startDate),
        startDate,
        stops,
    }
}

export const fetchTrips = async (): Promise<Trip[]> => {
    const docs = await sanity.fetch<SanityTrip[]>(TRIPS_QUERY)
    return docs
        .map(fromSanity)
        .filter((trip): trip is Trip => trip !== undefined)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
}
