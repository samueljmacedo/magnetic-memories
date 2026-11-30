import L from "leaflet";
import type {LatLngTuple, Map as LeafletMap} from "leaflet";
import {useEffect, useMemo, useState} from "react";
import type {CSSProperties} from "react";
import {CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, ZoomControl} from "react-leaflet";
import {useJourneys} from "../../context/JourneysContext.tsx";
import {currentLocation} from "@/data/data.ts";
import {formatDate} from "@/utils/format.ts";
import {useTranslation} from "react-i18next";
import {countryName, pickLanguage} from "@/utils/localized.ts";
import CountUp from "@/components/CountUp/CountUp.tsx";
import {flightArc, formatCoordinates} from "@/utils/map.ts";
import {getYear} from "@/utils/format.ts";
import {ALL_FILTER} from "@/utils/journey.ts";
import type {Trip} from "@/lib/trips.ts";
import "leaflet/dist/leaflet.css";
import "./TravelMap.css";

const TILE_URL = "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=cb1_52nx_1_b46cb5873b4f9aafc33d597a";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

const pinIcon = L.divIcon({
    className: "map-marker",
    html: '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" fill="currentColor"/><circle class="map-marker-dot" cx="12" cy="10" r="3"/></svg>',
    iconSize: [30, 30],
    iconAnchor: [15, 27],
    popupAnchor: [0, -25],
});

const hereIcon = L.divIcon({
    className: "map-here",
    html: '<span class="map-here-ping"></span><span class="map-here-dot"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
});

const countUnique = (values: string[]) => new Set(values).size

const boundsOptions = {
    paddingTopLeft: [48, 64] as [number, number],
    paddingBottomRight: [48, 48] as [number, number],
    maxZoom: 5,
}
const focusBoundsOptions = {
    paddingTopLeft: [40, 80] as [number, number],
    paddingBottomRight: [40, 76] as [number, number],
    maxZoom: 7,
}

type Point = [number, number]

const tripLegs = (trip: Trip, index: number) =>
    trip.stops.slice(1).map((stop, i) => {
        const from = trip.stops[i]
        const a: Point = [from.lat, from.lng]
        const b: Point = [stop.lat, stop.lng]
        const isFlight = stop.travelMode === 'flight'
        return {
            key: `${trip.id}-${stop.key}`,
            isFlight,
            positions: isFlight ? flightArc(a, b, 0.18 + (index % 3) * 0.06) : [a, b],
        }
    })

const samePlace = (a: {lat: number, lng: number}, b: {lat: number, lng: number}) =>
    Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lng - b.lng) < 0.01

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const TravelMap = () => {
    const {journeys, trips, status} = useJourneys()
    const {i18n, t} = useTranslation()
    const [map, setMap] = useState<LeafletMap | null>(null)
    const [chosenYear, setChosenYear] = useState<string | null>(null)
    const [highlightedTrip, setHighlightedTrip] = useState<string | null>(null)

    const journeysInTrips = useMemo(
        () => new Set(trips.flatMap((trip) => trip.stops.map((stop) => stop.journeyId).filter(Boolean))),
        [trips])

    const years = useMemo(() => Array.from(new Set([
        ...trips.map((trip) => trip.year),
        ...journeys.filter((journey) => !journeysInTrips.has(journey.id)).map((journey) => getYear(journey.startDate)),
    ])).sort().reverse(), [trips, journeys, journeysInTrips])

    const year = chosenYear ?? years[0] ?? ALL_FILTER
    const showsAllYears = year === ALL_FILTER

    const visibleTrips = useMemo(
        () => showsAllYears ? trips : trips.filter((trip) => trip.year === year),
        [trips, year, showsAllYears])

    const visibleJourneys = useMemo(() => {
        if (showsAllYears) return journeys
        const inVisibleTrips = new Set(visibleTrips.flatMap((trip) => trip.stops.map((stop) => stop.journeyId)))
        return journeys.filter((journey) => inVisibleTrips.has(journey.id)
            || (!journeysInTrips.has(journey.id) && getYear(journey.startDate) === year))
    }, [journeys, visibleTrips, journeysInTrips, year, showsAllYears])

    const paths = useMemo(
        () => visibleTrips.map((trip, index) => ({trip, legs: tripLegs(trip, index)})),
        [visibleTrips])

    const stopovers = useMemo(() => {
        if (showsAllYears) return []
        const pinned = new Set(visibleJourneys.map((journey) => journey.id))
        return visibleTrips.flatMap((trip) => trip.stops
            .filter((stop) => !(stop.journeyId && pinned.has(stop.journeyId)) && !samePlace(stop, currentLocation))
            .map((stop) => ({trip, stop})))
    }, [visibleTrips, visibleJourneys, showsAllYears])

    const bounds = useMemo(() => {
        const points: LatLngTuple[] = showsAllYears
            ? [...journeys.map((journey): LatLngTuple => [journey.lat, journey.lng]), [currentLocation.lat, currentLocation.lng]]
            : [
                ...visibleJourneys.map((journey): LatLngTuple => [journey.lat, journey.lng]),
                ...paths.flatMap(({legs}) => legs.flatMap((leg) => leg.positions)),
            ]
        if (points.length === 0) points.push([currentLocation.lat, currentLocation.lng])
        return L.latLngBounds(points)
    }, [journeys, visibleJourneys, paths, showsAllYears])

    const boundsKey = bounds.toBBoxString()

    useEffect(() => {
        if (!map) return
        const options = showsAllYears ? boundsOptions : focusBoundsOptions
        if (prefersReducedMotion()) map.fitBounds(bounds, options)
        else map.flyToBounds(bounds, {...options, duration: 0.9})
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, boundsKey])

    const chooseYear = (value: string) => {
        setHighlightedTrip(null)
        setChosenYear(value)
    }

    const focusTrip = (trip: Trip, index: number) => {
        setHighlightedTrip(trip.id)
        if (!map) return
        const tripBounds = L.latLngBounds(tripLegs(trip, index).flatMap((leg) => leg.positions))
        if (prefersReducedMotion()) map.fitBounds(tripBounds, focusBoundsOptions)
        else map.flyToBounds(tripBounds, {...focusBoundsOptions, duration: 0.9})
    }

    const pathStyle = (trip: Trip, isFlight: boolean) => {
        const isHighlighted = highlightedTrip === trip.id
        const isFaded = showsAllYears ? !isHighlighted : highlightedTrip !== null && !isHighlighted
        return {
            color: trip.color,
            weight: isHighlighted ? 3.5 : showsAllYears ? 1.5 : 2.5,
            opacity: isFaded ? 0.22 : 0.9,
            dashArray: isFlight ? '1 7' : undefined,
            lineCap: 'round' as const,
            className: 'trip-path',
        }
    }

    const stats = [
        {label: t('map.label.countries'), value: countUnique(journeys.map((journey) => journey.country))},
        {label: t('map.label.cities'), value: countUnique(journeys.map((journey) => journey.city))},
        {label: t('map.label.continents'), value: countUnique(journeys.map((journey) => journey.continent).filter(Boolean))},
    ]

    return (
        <section className="map-section" id="map">
            <div className="section-wrap map-layout">
                <div className="map-copy">
                    <p className="eyebrow">
                        {t('map.eyebrow')}
                    </p>
                    <h2 className="heading-display">
                        {t('map.title.p1')}
                        <br /><i>{t('map.title.p2')}</i>
                    </h2>
                    <p className="text-body map-description">
                        {t('map.description')}
                    </p>
                    <div className="map-stats">
                        {stats.map((stat) => (
                            <div key={stat.label}>
                                <strong>
                                    <CountUp to={stat.value} mode="roll" duration={1.8} prefix={stat.value < 10 ? '0' : ''}
                                             startWhen={status !== 'loading'} />
                                </strong>
                                <span className="meta-label">{stat.label}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="map-art">
                    <div className="map-paper">
                        {status === 'loading' ? (
                            <p className="map-status meta-label" role="status">Loading map…</p>
                        ) : (
                        <MapContainer
                            ref={setMap}
                            className="map-container"
                            bounds={bounds}
                            minZoom={2}
                            zoomSnap={0.5}
                            maxBounds={[[-85, -180], [85, 180]]}
                            maxBoundsViscosity={1}
                            boundsOptions={showsAllYears ? boundsOptions : focusBoundsOptions}
                            scrollWheelZoom={false}
                            zoomControl={false}
                            dragging={!L.Browser.mobile}>
                            <TileLayer
                              url={TILE_URL}
                              attribution={TILE_ATTRIBUTION}
                              subdomains="abcd"
                              maxZoom={19}
                              noWrap
                            />
                            <ZoomControl position="bottomright" />
                            {paths.map(({trip, legs}) => legs.map((leg) => (
                                <Polyline
                                    key={leg.key}
                                    positions={leg.positions}
                                    pathOptions={pathStyle(trip, leg.isFlight)}
                                    eventHandlers={{
                                        mouseover: () => setHighlightedTrip(trip.id),
                                        mouseout: () => setHighlightedTrip(null),
                                    }}>
                                    <Tooltip sticky className="trip-tooltip">
                                        {pickLanguage(trip.title, i18n.resolvedLanguage)} · {trip.year}
                                    </Tooltip>
                                </Polyline>
                            )))}
                            {stopovers.map(({trip, stop}) => (
                                <CircleMarker
                                    key={`${trip.id}-${stop.key}-dot`}
                                    center={[stop.lat, stop.lng]}
                                    radius={4.5}
                                    pathOptions={{color: trip.color, weight: 2, fillOpacity: 1, className: 'trip-stop'}}>
                                    <Tooltip className="trip-tooltip" direction="top" offset={[0, -6]}>
                                        {stop.name} · {t('map.label.stopover')}
                                    </Tooltip>
                                </CircleMarker>
                            ))}
                            {visibleJourneys.map((journey) => (
                                <Marker
                                    key={journey.id}
                                    position={[journey.lat, journey.lng]}
                                    icon={pinIcon}
                                    title={`${journey.city}, ${countryName(t, journey.country)}`}
                                    alt={`${journey.city}, ${countryName(t, journey.country)}`}>
                                    <Popup className="journey-popup" minWidth={208} maxWidth={208}>
                                        <figure className="popup-card">
                                            <img src={journey.image} alt={`${journey.city}, ${countryName(t, journey.country)}`} />
                                            <figcaption>
                                                <span className="meta-label">{pickLanguage(journey.tag, i18n.resolvedLanguage)}</span>
                                                <strong>{journey.city}</strong>
                                                <em>{countryName(t, journey.country)} · {formatDate(journey.startDate, i18n.resolvedLanguage)}</em>
                                            </figcaption>
                                        </figure>
                                    </Popup>
                                </Marker>
                            ))}
                            <Marker
                                position={[currentLocation.lat, currentLocation.lng]}
                                icon={hereIcon}
                                title={`${currentLocation.city}, ${countryName(t, currentLocation.country)}`}
                                alt={`Current location: ${currentLocation.city}, ${countryName(t, currentLocation.country)}`}>
                                <Popup className="journey-popup" minWidth={160} maxWidth={208}>
                                    <p className="popup-here">
                                        <span className="meta-label">{t('map.label.current')}</span>
                                        <strong>{currentLocation.city}</strong>
                                        <em>{countryName(t, currentLocation.country)} · {t('map.label.here')}</em>
                                    </p>
                                </Popup>
                            </Marker>
                        </MapContainer>
                        )}
                        {status !== 'loading' && years.length > 0 && (
                            <div className="map-years" role="group" aria-label={t('map.filter.label')}>
                                {[ALL_FILTER, ...years].map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        className="map-year meta-label"
                                        aria-pressed={year === value}
                                        onClick={() => chooseYear(value)}>
                                        {value === ALL_FILTER ? t('journeys.filter.allYears') : value}
                                    </button>
                                ))}
                            </div>
                        )}
                        {!showsAllYears && visibleTrips.length > 0 && (
                            <ul className="map-legend" aria-label={t('map.legend')}>
                                {visibleTrips.map((trip, index) => (
                                    <li key={trip.id}>
                                        <button
                                            type="button"
                                            aria-pressed={highlightedTrip === trip.id}
                                            style={{'--trip-color': trip.color} as CSSProperties}
                                            onClick={() => focusTrip(trip, index)}
                                            onMouseEnter={() => setHighlightedTrip(trip.id)}
                                            onMouseLeave={() => setHighlightedTrip(null)}
                                            onFocus={() => setHighlightedTrip(trip.id)}
                                            onBlur={() => setHighlightedTrip(null)}>
                                            <span className="map-legend-swatch" aria-hidden="true" />
                                            {pickLanguage(trip.title, i18n.resolvedLanguage)}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <span className="map-coord meta-label">{formatCoordinates(currentLocation.lat, currentLocation.lng)}</span>
                        <span className="map-compass meta-label">N<br /><span>✳</span></span>
                    </div>
                    <div className="tape map-tape" />
                </div>
            </div>
        </section>
    );
}

export default TravelMap;
