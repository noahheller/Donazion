'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../aws"
import { ArrowLeft, ArrowRight, Search } from 'lucide-react'
import { Alert, Button, Empty } from '@/components/ui'
import CenterCard from './CenterCard'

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
        <div>
            <form className="toolbar" onSubmit={search}>
                <label htmlFor="wish" className="sr-only">Wishlist Item</label>
                <div className="search-input">
                    <Search size={19} />
                    <input type="text" id="wish" placeholder="Wishlist Item, e.g. Winter coat" value={wish} onChange={(e) => setWish(e.target.value)} required />
                </div>
                <Button type="submit" disabled={loading}>Search</Button>
            </form>

            {error && <Alert kind="error">{error}</Alert>}
            {loading && <p className="loading" role="status">Loading donation centers...</p>}
            {centers?.length === 0 && <Empty title="No donation centers have that item on their wishlist." />}

            {onSiteCenters.length > 0 && (
                <div className="center-grid">
                    {onSiteCenters.map((center, index) => (
                        <CenterCard key={center.name} index={index} center={center} />
                    ))}
                </div>
            )}

      {totalPage > 1 && (
        <nav className="pagination" aria-label="Donation Centers">
          <button aria-label="Previous" onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1}>
            <ArrowLeft size={17} />
          </button>
          <span>
            {page} of {totalPage}
          </span>
          <button aria-label="Next" onClick={() => setPage((p) => Math.min(p + 1, totalPage))} disabled={page === totalPage}>
            <ArrowRight size={17} />
          </button>
        </nav>
      )}
        </div>
    )
}
