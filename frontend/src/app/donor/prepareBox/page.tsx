'use client'

import React from 'react'
import { isAxiosError } from 'axios'
import instance from '../../aws'

interface DonationCenter {
  name: string
  location: {
    lat: number
    lon: number
    address: string
    zipCode?: string
  }
}

interface Box {
  donationCenter: DonationCenter
  items: unknown[]
  boxPrepared: boolean
}

interface CentersResponse {
  donationCenters?: DonationCenter[]
  statusCode?: number
  error?: string
  message?: string
}

interface PrepareBoxResponse {
  box?: Omit<Box, 'boxPrepared'>
  statusCode?: number
  error?: string
  message?: string
}

export default function PrepareBox() {
  const [zipCode, setZipCode] = React.useState('')
  const [radius, setRadius] = React.useState('')
  const [centers, setCenters] = React.useState<DonationCenter[]>([])
  const [selectedCenterName, setSelectedCenterName] = React.useState('')
  const [preparedBox, setPreparedBox] = React.useState<Box | null>(null)
  const [searched, setSearched] = React.useState(false)
  const [findingCenters, setFindingCenters] = React.useState(false)
  const [preparing, setPreparing] = React.useState(false)
  const [error, setError] = React.useState('')

  async function findCenters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setCenters([])
    setSelectedCenterName('')
    setPreparedBox(null)
    setSearched(false)

    try {
      setFindingCenters(true)
      const { data } = await instance.post<CentersResponse>(
        'donor/mapDonationCenters',
        {
          zipCode: zipCode.trim(),
          radius: Number(radius),
        },
      )

      if (data.statusCode && data.statusCode >= 400) {
        setError(data.error || data.message || 'Unable to load donation centers')
        return
      }

      if (!Array.isArray(data.donationCenters)) {
        setError(data.error || data.message || 'API did not return donation centers')
        return
      }

      setCenters(data.donationCenters)
      setSearched(true)
    } catch (e: unknown) {
      const apiError = isAxiosError<CentersResponse>(e)
        ? e.response?.data
        : undefined

      setError(
        apiError?.error ||
          apiError?.message ||
          (e instanceof Error ? e.message : 'Unable to load donation centers'),
      )
    } finally {
      setFindingCenters(false)
    }
  }

  async function prepareBox(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPreparedBox(null)

    const selectedCenter = centers.find(
      (center) => center.name === selectedCenterName,
    )

    if (!selectedCenter) {
      setError('Select a donation center first')
      return
    }

    try {
      setPreparing(true)
      const { data } = await instance.post<PrepareBoxResponse>(
        'donor/prepareBox',
        { donationCenter: selectedCenter },
      )

      if (data.statusCode && data.statusCode >= 400) {
        setError(data.error || data.message || 'Unable to prepare box')
        return
      }

      if (!data.box) {
        setError(data.error || data.message || 'API did not return a prepared box')
        return
      }

      const box: Box = {
        ...data.box,
        boxPrepared: true,
      }
      window.localStorage.setItem('preparedBox', JSON.stringify(box))
      setPreparedBox(box)
    } catch (e: unknown) {
      const apiError = isAxiosError<PrepareBoxResponse>(e)
        ? e.response?.data
        : undefined

      setError(
        apiError?.error ||
          apiError?.message ||
          (e instanceof Error ? e.message : 'Unable to prepare box'),
      )
    } finally {
      setPreparing(false)
    }
  }

  return (
    <main>
      <h1>Prepare a Donation Box</h1>

      {error && <p role="alert">{error}</p>}

      <form onSubmit={findCenters}>
        <div>
          <label htmlFor="zipCode">ZIP code</label>
          <input
            id="zipCode"
            value={zipCode}
            onChange={(event) => setZipCode(event.target.value)}
            inputMode="numeric"
            required
          />
        </div>

        <div>
          <label htmlFor="radius">Search radius (miles)</label>
          <input
            id="radius"
            type="number"
            min="1"
            step="1"
            value={radius}
            onChange={(event) => setRadius(event.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={findingCenters}>
          {findingCenters ? 'Finding centers...' : 'Find Donation Centers'}
        </button>
      </form>

      {searched && centers.length === 0 && (
        <p>No donation centers were found within that radius.</p>
      )}

      {centers.length > 0 && (
        <form onSubmit={prepareBox}>
          <label htmlFor="donationCenter">Choose a donation center</label>
          <select
            id="donationCenter"
            value={selectedCenterName}
            onChange={(event) => {
              setSelectedCenterName(event.target.value)
              setPreparedBox(null)
            }}
            required
          >
            <option value="">Select a center</option>
            {centers.map((center) => (
              <option key={center.name} value={center.name}>
                {center.name} — {center.location.address}
              </option>
            ))}
          </select>

          <button type="submit" disabled={preparing}>
            {preparing ? 'Preparing...' : 'Prepare Box'}
          </button>
        </form>
      )}

      {preparedBox && (
        <section aria-live="polite">
          <h2>Box prepared</h2>
          <p>Assigned to: {preparedBox.donationCenter.name}</p>
          <p>Address: {preparedBox.donationCenter.location.address}</p>
          <p>Your box is ready for items.</p>
        </section>
      )}
    </main>
  )
}
