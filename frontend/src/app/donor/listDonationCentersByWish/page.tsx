'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"

interface DonationCenter {
    name: string;
    location: {
        lat: number
        lon: number
        address: string
        zipCode?: string
    }
}

const PAGE_SIZE = 6;

function errorMessage(e: any): string {
    return e?.response?.data?.message ?? e?.response?.data?.error ?? e?.message ?? String(e)
}

export default function ListDonationCentersByWish() {
    const [wish, setWish] = React.useState('')
    const [centers, setDonationCenters] = React.useState<DonationCenter[] | null>(null)
    const [loading, setLoading] = React.useState(false)
    const [error, setError] = React.useState('')
    const [page, setPage] = React.useState(1)

    async function search(e: React.FormEvent) {
        e.preventDefault()
        setError('')
        setLoading(true)
        try {
            const { data } = await instance.post('donor/listDonationCentersByWish', { wish })
            setDonationCenters(Array.isArray(data?.donationCenters) ? data.donationCenters : [])
            setPage(1)
        } catch (err) {
            setDonationCenters(null)
            setError(errorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    const totalPage = centers ? Math.ceil(centers.length / PAGE_SIZE) : 1
    const start = (page - 1) * PAGE_SIZE
    const onSiteCenters = centers?.slice(start, start + PAGE_SIZE) ?? []

    return (
        <main>
            <h1>List Donation Centers By Wishlist Item</h1>

            <form onSubmit={search}>
                <label htmlFor="wish">Wishlist Item: </label>
                <input type="text" id="wish" value={wish} onChange={(e) => setWish(e.target.value)} required />
                <button type="submit" disabled={loading}>Search</button>
            </form>

            {error && <p role="alert">{error}</p>}
            {loading && <p role="status">Loading donation centers...</p>}
            {centers?.length === 0 && <p>No donation centers have that item on their wishlist.</p>}

            {onSiteCenters.length > 0 && (
                <ul>
                    {onSiteCenters.map((center) => (
                        <li key={center.name}>
                            <h2>{center.name}</h2>
                            <p>lat: {center.location.lat}, lon: {center.location.lon}</p>
                            <p>address: {center.location.address}</p>
                            <p>zipCode: {center.location.zipCode}</p>
                        </li>
                    ))}
                </ul>
            )}

            {totalPage > 1 && (
                <nav aria-label="Donation Centers">
                    <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}>
                        Previous
                    </button>
                    <span>
                        {page} of {totalPage}
                    </span>
                    <button onClick={() => setPage((p) => Math.min(p + 1, totalPage))} disabled={page === totalPage}>
                        Next
                    </button>
                </nav>
            )}
        </main>
    )
}
