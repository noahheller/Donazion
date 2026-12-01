'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import {isAxiosError} from "axios"
import instance from "../../aws"

interface DonationCenter{
    name: string
    location: {
        lat: number
        lon: number
        address: string
        zipCode?: string
    }
}
interface Box{
    donationCenter: DonationCenter
    items: unknown[]
    boxPrepared: boolean
}
interface CentersResponse{
    donationCenters?: DonationCenter[]
    statusCode?: number
    error?: string
    message?: string
}
interface PrepareBoxResponse{
    box?: Omit<Box, 'boxPrepared'>
    statusCode?: number
    error?: string
    message?: string
}
export default function PrepareBox(){
  const [centers, setCenters] = React.useState<DonationCenter[]>([])
  const [selectedCenterName, setSelectedCenterName] = React.useState('')
  const [preparedBox, setPreparedBox] = React.useState<Box | null>(null)
  const [loadingCenters, setLoadingCenters] = React.useState(true)
  const [preparing, setPreparing] = React.useState(false)
  const [error, setError] = React.useState('')
  React.useEffect(() => {
    const controller = new AbortController()
    async function loadCenters(){
      try{
        const{data} = await instance.get<CentersResponse>(
          'donor/listDonationCenters',
           {signal: controller.signal},
        )
        if (data.statusCode && data.statusCode >= 400){
          throw new Error(data.error || 'Unable to load donation centers')
        }
        if (!Array.isArray(data.donationCenters)){
          throw new Error('API did not return a list of donation centers')
        }
        if (!controller.signal.aborted){
          setCenters(data.donationCenters)
        }
      } catch (e: unknown){
        if (controller.signal.aborted) return
        const apiError = isAxiosError<CentersResponse>(e)
          ? e.response?.data
          : undefined
        setError(
            apiError?.error ||
              apiError?.message ||
              (e instanceof Error ? e.message : 'Unable to load donation centers')
        )
      } finally {
        if (!controller.signal.aborted){
            setLoadingCenters(false)
        }
      }
    }
    void loadCenters()
    return () => controller.abort()
  }, [])
  async function prepareBox(event: React.FormEvent<HTMLFormElement>){
    event.preventDefault()
    setError('')
    setPreparedBox(null)
    const selectedCenter = centers.find(
        (center) => center.name === selectedCenterName,
    )
    if (!selectedCenter){
        setError('Select a donation center first')
        return
    }
    try {
        setPreparing(true)
        const{data} = await instance.post<PrepareBoxResponse>(
            'donor/prepareBox',
            {donationCenter: selectedCenter},
        )
        if (data.statusCode && data.statusCode >= 400){
            setError(data.error || 'Unable to prepare box')
            return
        }
        if (!data.box){
            setError(data.error || data.message || 'API did not return a prepared box')
            return
        }
        const box: Box = {
            ...data.box,
            boxPrepared: true,
        }
        window.localStorage.setItem('preparedBox', JSON.stringify(box))
        setPreparedBox(box)
    } catch (e: unknown){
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

      {loadingCenters ? (
        <p role="status">Loading donation centers...</p>
      ) : centers.length === 0 ? (
        <p>No donation centers are available.</p>
      ) : (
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
                {center.name}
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
          {preparedBox.donationCenter.location.zipCode && (
            <p>ZIP code: {preparedBox.donationCenter.location.zipCode}</p>
          )}
          <p>Your box is ready for items.</p>
        </section>
        )}
    </main>
  )
}