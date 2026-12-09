'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import {isAxiosError} from "axios"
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

interface DonationCenterResponse {
  donationCenters: DonationCenter[];
  statusCode?: number
  error?: string
  message?: string
  page: number
  totalPages: number
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
})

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
    <main>
      <h1>List Donation Centers</h1>
      {error && <p role="alert">{error}</p>}
      {!centers && !error && <p role="status">Loading donation centers...</p>}
      {centers?.totalPages === 0 && <p>No donation centers have been registered.</p>}
      {centers && centers.totalPages > 0 && centers.donationCenters.length === 0 && (
        <p>No donation centers on this page.</p>
      )}

      <ul>
        {centers?.donationCenters.map((center) => (
          <li key={center.name}>
            <h2>{center.name}</h2>
            <p>lat: {center.location.lat}, lon: {center.location.lon}</p>
            <p>address: {center.location.address}</p>
            <p>zipCode: {center.location.zipCode}</p>
          </li>
        ))}
      </ul>

      {centers && (centers.totalPages > 1 || centers.page > 1) && (
        <div>
          {centers.page > 1 && (
            <button onClick={() => goToPage(centers.page - 1)}>Previous</button>
          )}
          <span>Page {centers.page} of {centers.totalPages}</span>
          {centers.page < centers.totalPages && (
            <button onClick={() => goToPage(centers.page + 1)}>Next</button>
          )}
        </div>
      )}
    </main>
  )
}


