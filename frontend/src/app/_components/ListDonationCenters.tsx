'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import {isAxiosError} from "axios"
import instance from "../aws"
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Alert, Empty } from '@/components/ui'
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

interface DonationCenterResponse {
  donationCenters: DonationCenter[];
  statusCode?: number
  error?: string
  message?: string
  page: number
  totalPages: number
}

export default function ListDonationCenters() {
  const [centers, setDonationCenters] = React.useState<DonationCenterResponse | null>(null)
  const [loading, setLoading] = React.useState<boolean>(true)
  const [error, setError] = React.useState('')
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    const controller = new AbortController()

    async function loadDonationCenters() {
      try {
        setLoading(true)
        const { data } = await instance.post("donor/listDonationCenters", { page:page }, { signal: controller.signal })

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
    <div>
      {error && <Alert kind="error">{error}</Alert>}
      {!centers && !error && <p className="loading" role="status">Loading donation centers...</p>}
      {centers?.totalPages === 0 && <Empty title="No donation centers have been registered." />}
      {centers && centers.totalPages > 0 && centers.donationCenters.length === 0 && (
        <Empty title="No donation centers on this page." />
      )}

      {centers && centers.donationCenters.length > 0 && (
        <div className="center-grid">
          {centers.donationCenters.map((center, index) => (
            <CenterCard key={center.name} index={index} center={center} />
          ))}
        </div>
      )}

      {centers && (centers.totalPages > 1 || centers.page > 1) && (
        <nav className="pagination" aria-label="Donation Centers">
          <button aria-label="Previous" onClick={() => goToPage(centers.page - 1)} disabled={centers.page <= 1}>
            <ArrowLeft size={17} />
          </button>
          <span>
            Page {centers.page} of {centers.totalPages}
          </span>
          <button aria-label="Next" onClick={() => goToPage(centers.page + 1)} disabled={centers.page >= centers.totalPages}>
            <ArrowRight size={17} />
          </button>
        </nav>
      )}
    </div>
  )
}
