const toDegreesMinutes = (value: number) => {
  const abs = Math.abs(value)
  let degrees = Math.floor(abs)
  let minutes = Math.round((abs - degrees) * 60)
  if (minutes === 60) {
    degrees += 1
    minutes = 0
  }
  return `${degrees}°${String(minutes).padStart(2, '0')}'`
}

/** 55.9533, -3.1883 -> "55°57' N · 3°11' W" */
export const formatCoordinates = (lat: number, lng: number) =>
  `${toDegreesMinutes(lat)} ${lat >= 0 ? 'N' : 'S'} · ${toDegreesMinutes(lng)} ${lng >= 0 ? 'E' : 'W'}`

type Point = [number, number]

/**
 * A curved flight path from a to b, as points for a Leaflet Polyline.
 * The curve bends to the left of the direction of travel, so a flight from Brazil to Europe
 * arcs north-west, like a real long-haul route on this map. A bigger bend means a rounder curve,
 * which keeps two trips that share a leg from drawing over each other.
 */
export const flightArc = (a: Point, b: Point, bend = 0.2, steps = 40): Point[] => {
    const control: Point = [
        (a[0] + b[0]) / 2 + (b[1] - a[1]) * bend,
        (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend,
    ]
    return Array.from({length: steps + 1}, (_, index) => {
        const t = index / steps
        const u = 1 - t
        return [
            u * u * a[0] + 2 * u * t * control[0] + t * t * b[0],
            u * u * a[1] + 2 * u * t * control[1] + t * t * b[1],
        ]
    })
}
