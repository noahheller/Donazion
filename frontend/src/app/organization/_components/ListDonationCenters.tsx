'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import {isAxiosError} from "axios"
import instance from "../../aws"
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Alert, Empty } from '@/components/ui'

interface DonationCenter {
  name: string;
  location: {
    lat: number
    lon: number
    address: string
    zipCode?: string
  }
  items?: number
  inventoryValue?: number
}

interface DonationCenterResponse {
  statusCode?: number
  error?: string
  message?: string
  donationCenters: DonationCenter[];
  page: number
  totalPages: number
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
})

export default function ListDonationCenters({ organization = false }: { organization?: boolean }) {
  const [loading, setLoading] = React.useState<boolean>(true)
  const [donationCenters, setDonationCenters] = React.useState<DonationCenterResponse | null>(null)
  const [error, setError] = React.useState('')
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    const controller = new AbortController()

    async function loadDonationCenters() {
      try {
        const token = localStorage.getItem('idToken');
        if (!token) {
          throw new Error('No authentication found, need to log in Organization');
        }

        setLoading(true)
        const { data } = await instance.post<DonationCenterResponse>('organization/listDonationCenters',
  { page }, { headers: { Authorization: token }, signal: controller.signal })

        if(data?.error || (data?.statusCode ?? 200) >= 400) {
          setError(data?.error || 'Unable to load donation centers')
        }

        if(!Array.isArray(data?.donationCenters)) {
          setError(data?.error || 'API failed to return list of donation centers')
        }

        if(!controller.signal.aborted) {
          setDonationCenters(data)
        }
      } catch (e) {
        if (controller.signal.aborted) {
          return
        }

        const apiError = isAxiosError<DonationCenterResponse>(e) ? e.response?.data : undefined
        setError(
          apiError?.error ??
          apiError?.message ??
          (e instanceof Error ? e.message : 'Unable to load donation centers'),
        )
       }
       finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }
    void loadDonationCenters()
      return () => controller.abort()

  }, [page])

  function goToPage(nextPage: number) {
    setPage(nextPage)
    setError('')
    setDonationCenters(null)
  }

  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <div>
          <h2>Donation Centers</h2>
          <p>Every registered center with its inventory size and value.</p>
        </div>
      </div>
      {error && <div className="table-status"><Alert kind="error">{error}</Alert></div>}
      {!donationCenters && !error && <p className="loading table-status">Loading donation centers...</p>}
      {donationCenters?.donationCenters.length === 0 && !loading && <Empty title="No donation centers found on this page." />}

      {donationCenters && donationCenters.donationCenters.length > 0 && (
        <div className="table center-table">
          <div className="tr th">
            <span>Name</span>
            <span>Address</span>
            <span>Zip code</span>
            <span>Items</span>
            <span>Inventory value</span>
          </div>
          {donationCenters.donationCenters.map((center) => (
            <div className="tr" key={center.name}>
              <strong>{center.name}</strong>
              <span>
                {center.location.address}
                <span className="coords">lat: {center.location.lat}, lon: {center.location.lon}</span>
              </span>
              <span>{center.location.zipCode}</span>
              <span>{center.items ?? 0}</span>
              <span>{currency.format(center.inventoryValue ?? 0)}</span>
            </div>
          ))}
        </div>
      )}

      {donationCenters && (donationCenters.totalPages > 1 || donationCenters.page > 1) && (
        <nav className="pagination table-pagination" aria-label="Donation Centers">
          <button aria-label="Previous" onClick={() => goToPage(donationCenters.page - 1)} disabled={donationCenters.page <= 1}>
            <ArrowLeft size={17} />
          </button>
          <span>Page {donationCenters.page} of {donationCenters.totalPages}</span>
          <button aria-label="Next" onClick={() => goToPage(donationCenters.page + 1)} disabled={donationCenters.page >= donationCenters.totalPages}>
            <ArrowRight size={17} />
          </button>
        </nav>
      )}
    </section>
  )

}
