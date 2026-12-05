'use client'
import dynamic from 'next/dynamic'
import instance from "../aws"
import { Button, Field, Alert } from '@/components/ui'
import React from 'react'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

interface Waypoint {
    id: string
    lat: number
    lon: number
    label?: string
}

interface WaypointMapProps {
    waypoints: Waypoint[]
    center?: [number, number]
    zoom?: number
    fitToWaypoints?: boolean // auto pan/zoom so every waypoint is visible when the list changes
    height?: string
}

// Leaflet touches `window` as soon as it is imported, which breaks server prerendering during
// `next build`. Load it (and react-leaflet) only in the browser.
// I dont understand this but prompted AI to fix my imports and it worked.
const WaypointMap = dynamic(async () => {
    const L = (await import('leaflet')).default
    const { MapContainer, TileLayer, Marker, Popup, useMap } = await import('react-leaflet')

    // Leaflet's default icon prepends a guessed folder path to the image URLs, which breaks
    // under Next.js and shows a broken-image box. Use an explicit pin icon instead.
    const imageUrl = (img: string | { src: string }) => typeof img === 'string' ? img : img.src
    const waypointIcon = L.icon({
        iconUrl: imageUrl(markerIcon),
        iconRetinaUrl: imageUrl(markerIcon2x),
        shadowUrl: imageUrl(markerShadow),
        iconSize: [25, 41],
        iconAnchor: [12, 41],   // tip of the pin sits on the location
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
    })

    function FitBounds({ waypoints }: { waypoints: Waypoint[] }) {
        const map = useMap()
        React.useEffect(() => {
            if (waypoints.length === 0) return
            if (waypoints.length === 1) {
                map.setView([waypoints[0].lat, waypoints[0].lon], Math.max(map.getZoom(), 13))
                return
            }
            map.fitBounds(L.latLngBounds(waypoints.map(w => [w.lat, w.lon] as [number, number])), { padding: [40, 40] })
        }, [map, waypoints])
        return null
    }

    return function WaypointMap({
        waypoints,
        center = [42.2746, -71.8063], // Worcester, MA
        zoom = 12,
        fitToWaypoints = true,
        height = '500px',
    }: WaypointMapProps) {
        return (
            <div style={{ height, width: '100%' }}>
                <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }}>
                    <TileLayer
                        attribution='&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {waypoints.map(w => (
                        <Marker key={w.id} position={[w.lat, w.lon]} icon={waypointIcon}>
                            {w.label && <Popup>{w.label}</Popup>}
                        </Marker>
                    ))}
                    {fitToWaypoints && <FitBounds waypoints={waypoints} />}
                </MapContainer>
            </div>
        )
    }
}, { ssr: false, loading: () => <p>Loading map…</p> })

interface DonationCenter {
    name: string
    location: {
        lat: number
        lon: number
        address: string
        zipCode?: string
    }
    distance?: number
}

function errorMessage(e: any): string {
    return e?.response?.data?.message ?? e?.response?.data?.error ?? e?.message ?? String(e)
}

export default function MapDonationCenters() {
    const [zipcode, setZipcode] = React.useState('')
    const [radius, setRadius] = React.useState('')
    const [message, setMessage] = React.useState('')
    const [waypoints, setWaypoints] = React.useState<Waypoint[]>([])

    async function mapDonationCenters(e: React.FormEvent) {
        e.preventDefault()
        setMessage('')
        try {
            const { data } = await instance.post('donor/mapDonationCenters', {
                zipCode: zipcode,
                radius: Number(radius),
            })

            const centers: DonationCenter[] = data.donationCenters ?? []
            setWaypoints(centers.map(c => ({
                id: c.name,
                lat: c.location.lat,
                lon: c.location.lon,
                label: `${c.name} — ${c.location.address}` + (c.distance != null ? ` (${c.distance} mi)` : ''),
            })))
            if (centers.length === 0) setMessage('No donation centers found in that area.')
        } catch (err) {
            setMessage(errorMessage(err))
        }
    }

    return (
        <div className="stack">
            <form className="map-search" onSubmit={mapDonationCenters}>
                <Field label="Zip code" value={zipcode} onChange={e => setZipcode(e.target.value)} inputMode="numeric" required />
                <Field label="Radius (miles)" type="number" value={radius} onChange={e => setRadius(e.target.value)} required />
                <Button type="submit">Search</Button>
            </form>
            {message && <Alert kind="error">{message}</Alert>}

            <div className="map-frame">
                <WaypointMap waypoints={waypoints} />
            </div>
        </div>
    )
}
