'use client'
import React from 'react'

import { isAxiosError } from "axios"
import instance from "../../aws"
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Alert, Empty } from '@/components/ui'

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
    <section className="panel table-panel">
      <div className="panel-head">
        <div>
          <h2>Inventory List</h2>
          <p>Items donated to this center.</p>
        </div>
      </div>
      {error && <div className="table-status"><Alert kind="error">{error}</Alert></div>}
      {!inventory && !error && <p className="loading table-status" role="status">Loading list inventory...</p>}
      {inventory?.inventory?.length === 0 && !loading && <Empty title="No inventory items found." />}

      {inventory?.inventory && inventory.inventory.length > 0 && (
        <div className="table inventory-table">
          <div className="tr th">
            <span>Item</span>
            <span>Category</span>
            <span>Value</span>
          </div>
          {inventory.inventory.map((item) => (
            <div className="tr" key={item.name}>
              <strong>{item.name}</strong>
              <span>{item.category}</span>
              <span>{currency.format(item.value)}</span>
            </div>
          ))}
        </div>
      )}

      {inventory && (inventory.totalPages > 1 || page > 1) && (
        <nav className="pagination table-pagination" aria-label="Inventory">
          <button aria-label="Previous" onClick={() => goToPage(page - 1)} disabled={page === 1}>
            <ArrowLeft size={17} />
          </button>
          <span>{page} of {inventory.totalPages}</span>
          <button aria-label="Next" onClick={() => goToPage(page + 1)} disabled={page === inventory.totalPages}>
            <ArrowRight size={17} />
          </button>
        </nav>
      )}
    </section>
  )
}
