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
  items?: number
  inventoryValue?: number
}

interface DonationCenterResponse {
  statusCode?: number
  error?: string
  message?: string
  donationCenters: DonationCenter[];
  page: number
  totalPage: number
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
        setLoading(true)
        const { data } = await instance.get("organization/listDonationCenters", { signal: controller.signal })

        if(data?.error || (data?.statusCode ?? 200) >= 400) {
          setError(data?.error || 'Unable to load donation centers')
        }

        if(!Array.isArray(data?.donationCenters)) {
          setError(data?.error || 'API failed to return list of donation centers')
        }

        if(!controller.signal.aborted) {
          setDonationCenters({
            ...data,
            donationCenters: data.donationCenters
          })
        }
      } catch (e: unknown) {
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

  }, [organization, page])

  function goToPage(nextPage: number) {
    setPage(nextPage)
    setError('')
    setDonationCenters(null)
  }

  return (
    <main>
        <h1>Donation Centers</h1>
        {error && <p>{error}</p>}
        {!donationCenters && !error && <p>Loading donation centers...</p>}
        {donationCenters?.donationCenters.length === 0 && !loading && <p>No donation centers found on this page.</p>}

        <ul>
            {donationCenters?.donationCenters.map((center) => (
                <li key={center.name}>
                    <h2>{center.name}</h2>
                    <p>lat: {center.location.lat}, lon: {center.location.lon}</p>
                    <p>address: {center.location.address}</p>
                    <p>zipCode: {center.location.zipCode}</p>
                    {organization && center.items !== undefined && center.inventoryValue !== undefined && (
                        <>
                            <p>Items: {center.items}</p>
                            <p>Inventory Value: {currency.format(center.inventoryValue)}</p>
                        </>
                    )}
                </li>
            ))}
        </ul>

        {donationCenters && (donationCenters.totalPage > 1 || donationCenters.page > 1) && (
            <div>
                {donationCenters.page > 1 && (
                    <button onClick={() => goToPage(donationCenters.page - 1)}>Previous</button>
                )}
                <span>Page {donationCenters.page} of {donationCenters.totalPage}</span>
                {donationCenters.page < donationCenters.totalPage && (
                    <button onClick={() => goToPage(donationCenters.page + 1)}>Next</button>
                )}
            </div>
        )}
    </main>
  )

}
