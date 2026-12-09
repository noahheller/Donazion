'use client'
import React from 'react'

import { isAxiosError } from "axios"
import instance from "../../aws"

interface InventoryList {
    statusCode?: number
    error?: string
    message?: string
    inventory?: { name: string, category: string, value: number }[]
    page: number
    totalPages: number
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
})

export default function ListInventory() {
  const [inventory, setInventory] = React.useState<InventoryList | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const controller = new AbortController()

    async function loadInventory() {
      setLoading(true)
      setError('')

      try {
        const token = localStorage.getItem('idToken')
        if (!token) {
          throw new Error('No authentication found, need to log in Donation Center');
        }

        const {data } = await instance.post<InventoryList>('/donationCenter/listInventory',
            { page },
            {
                signal: controller.signal,
                headers: { Authorization: token }}
        )
         if (data.error || (data.statusCode ?? 200) >= 400) {
          throw new Error(data.error ?? data.message ?? 'Unable to load the dashboard.')
        }

        if(!controller.signal.aborted) {
          setInventory(data);
        }
      } catch (e) {
        if (controller.signal.aborted) {
            return
        }
        const apiError = isAxiosError(e) ? e.response?.data?.message : String(e);
        setError(apiError);
    } finally {
        setLoading(false);
     }
    }

    void loadInventory();
    return () => {
        controller.abort()
    }
  }, [page])

  function goToPage(nextPage: number) {
    setError('');
    setInventory(null);
    setPage(nextPage);
  }

  return (
    <div>
        <h1>Inventory List</h1>
        {error && <p>{error}</p>}
        {!inventory && !error && <p role = "status">Loading list inventory...</p>}
        {inventory?.inventory?.length === 0 && !loading && <p>No inventory items found.</p>}

        <ul>
            {inventory?.inventory?.map((item) => (
                <li key={item.name}>
                    <h2>{item.name}</h2>
                    <p>Category: {item.category}</p>
                    <p>Value: {currency.format(item.value)}</p>
                </li>
            ))}
        </ul>

        {inventory && (inventory.totalPages > 1 || page > 1) && (
            <div>
                <button onClick={() => goToPage(page - 1)} disabled={page === 1}>
                    Previous
                </button>
                <span> {page} of {inventory.totalPages} </span>
                <button onClick={() => goToPage(page + 1)} disabled={page === inventory.totalPages}>
                    Next
                </button>
            </div>
        )}
    </div>
  )
}
