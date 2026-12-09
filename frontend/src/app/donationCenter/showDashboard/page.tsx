'use client'
import React from 'react'

import { isAxiosError } from "axios"
import instance from "../../aws"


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
    <main>
      <h1>Donation Center Dashboard</h1>
      {error && <p role="alert">{error}</p>}
      {!dashboardData && !error && <p role = "status">Loading dashboard...</p>}

      {dashboardData && (
        <div>
          <h2>Dashboard Data</h2>
          <p>Inventory count: {dashboardData.inventoryCount}</p>
          <p>Inventory value: {currency.format(dashboardData.inventoryValue)}</p>

          <section>
            <h2>Wishlist</h2>
            {dashboardData.wishlist.length === 0 && (
                <p> {page === 1 ? 'No items in wishlist.' : 'No wishlist items on this page.'}</p>
            )}
            <ul>
              {dashboardData.wishlist.map((item) => (
                <li key={item.name}>
                  {item.name} : {currency.format(item.lowPrice)} - {currency.format(item.highPrice)}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>Recent Donations</h2>
            {dashboardData.recentDonations.length === 0 && (
                <p> {page === 1 ? 'No recent donations.' : 'No recent donations on this page.'}</p>
                )}
            <ul>
              {dashboardData.recentDonations.map((donation) => (
                <li key={donation.name}>
                  {donation.name} : {currency.format(donation.price)}
                </li>
              ))}
            </ul>
          </section>

          {(dashboardData.totalPages > 1 || page > 1) && (
            <nav>
              {page > 1 && (
                <button onClick={() => goToPage(page - 1)}>Previous</button>
              )}
              <span>Page {page} of {dashboardData.totalPages}</span>
              {page < dashboardData.totalPages && (
                <button onClick={() => goToPage(page + 1)}>Next</button>
              )}
            </nav>
          )}
        </div>
      )}
    </main>
  )
}

