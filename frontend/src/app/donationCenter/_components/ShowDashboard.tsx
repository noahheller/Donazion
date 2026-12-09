'use client'
import React from 'react'

import { isAxiosError } from "axios"
import instance from "../../aws"
import { ArrowLeft, ArrowRight, Building2, DollarSign, Package } from 'lucide-react'
import { Alert, Empty } from '@/components/ui'


interface CategoryItem {
  name: string
  lowPrice: number
  highPrice: number
}

interface DonationCenterDashboard {
  statusCode: 200
  name: string
  inventoryCount: number
  inventoryValue: number
  wishlist: CategoryItem[]
  recentDonations: {
    name: string
    price: number
    categoryItem: CategoryItem
  }[]
  page:number
  totalPages:number
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
});

interface ApiError {
  statusCode?: number
  error?: string
  message?: string
}

export default function ShowDashboard() {
  const [dashboardData, setDashboardData] = React.useState<DonationCenterDashboard | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const controller = new AbortController()

    async function loadDashboard() {
      try {
        const token = localStorage.getItem('idToken');
        if (!token) {
          throw new Error('No authentication found, need to log in Donation Center');
        }

        const { data } = await instance.post<DonationCenterDashboard & ApiError> (
          '/donationCenter/showDashboard',
          { page },
          {headers: {Authorization: token},
           signal: controller.signal,
          },
        )

        if(data.error || (data.statusCode !== 200)) {
          throw new Error(data.error ?? data.message ?? 'Unable to load the dashboard.')
        }

        if(!Array.isArray(data.wishlist) || !Array.isArray(data.recentDonations)) {
          throw new Error('Invalid dashboard data received.');
        }

        if(!controller.signal.aborted) {
          setDashboardData(data);
        }

      } catch (e) {
        if (controller.signal.aborted) {
          return
        }
        const apiError = isAxiosError<ApiError>(e) ? e.response?.data : undefined;
        setError(
          apiError?.error ??
          apiError?.message ??
          (e instanceof Error ? e.message : 'Unable to load dashboard'),
        );
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      controller.abort()
    }
  }, [page])

  function goToPage(nextPage: number) {
    setError('');
    setDashboardData(null);
    setPage(nextPage);
  }

  return (
    <div className="stack">
      {error && <Alert kind="error">{error}</Alert>}
      {!dashboardData && !error && <p className="loading" role="status">Loading dashboard...</p>}

      {dashboardData && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span><Building2 size={20} /></span>
              <div><small>Donation center</small><strong>{dashboardData.name}</strong></div>
            </div>
            <div className="stat-card">
              <span><Package size={20} /></span>
              <div><small>Inventory count</small><strong>{dashboardData.inventoryCount}</strong></div>
            </div>
            <div className="stat-card">
              <span><DollarSign size={20} /></span>
              <div><small>Inventory value</small><strong>{currency.format(dashboardData.inventoryValue)}</strong></div>
            </div>
          </div>

          <div className="dash-grid">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Wishlist</h2>
                  <p>Items this center is asking for and their value range.</p>
                </div>
              </div>
              {dashboardData.wishlist.length === 0 && <Empty title={page === 1 ? 'No items in wishlist.' : 'No wishlist items on this page.'} />}
              <ul className="simple-list">
                {dashboardData.wishlist.map((item) => (
                  <li key={item.name}>
                    <span>{item.name}</span>
                    <span className="note">{currency.format(item.lowPrice)} – {currency.format(item.highPrice)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Recent Donations</h2>
                  <p>The latest items donated to this center.</p>
                </div>
              </div>
              {dashboardData.recentDonations.length === 0 && <Empty title={page === 1 ? 'No recent donations.' : 'No recent donations on this page.'} />}
              <ul className="simple-list">
                {dashboardData.recentDonations.map((donation) => (
                  <li key={donation.name}>
                    <span>{donation.name}</span>
                    <span className="note">{currency.format(donation.price)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {(dashboardData.totalPages > 1 || page > 1) && (
            <nav className="pagination" aria-label="Dashboard">
              <button aria-label="Previous" onClick={() => goToPage(page - 1)} disabled={page <= 1}>
                <ArrowLeft size={17} />
              </button>
              <span>Page {page} of {dashboardData.totalPages}</span>
              <button aria-label="Next" onClick={() => goToPage(page + 1)} disabled={page >= dashboardData.totalPages}>
                <ArrowRight size={17} />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
