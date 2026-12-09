'use client'
import React from 'react'

import { isAxiosError } from "axios"
import instance from "../../aws"
import { ArrowLeft, ArrowRight, Building2, FolderTree, User } from 'lucide-react'
import { Alert, Empty } from '@/components/ui'


interface CategoryItem {
  name: string
  lowPrice: number
  highPrice: number
}

interface CategoryList {
  name: string
  items: CategoryItem[]
};

interface OrganizationDashboard {
  username: string
  totalCenters: number
  categories: CategoryList[]
  page:number
  totalPages:number
}

const dollarCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
});

interface ApiError {
  statusCode?: number
  error?: string
  message?: string
}

export default function ShowDashboard() {
  const [dashboardData, setDashboardData] = React.useState<OrganizationDashboard | null>(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const controller = new AbortController()

    async function loadDashboard() {
      try {
        const token = localStorage.getItem('idToken');
        if (!token) {
          throw new Error('No authentication found, need to log in Organization');
        }

        const response = await instance.post<OrganizationDashboard & ApiError> (
          '/organization/showDashboard',
          { page },
          {headers: {Authorization: token},
           signal: controller.signal,
          },
        )

        if (response.data.error || (response.data.statusCode ?? 200) >= 400) {
          throw new Error(response.data.error ?? response.data.message ?? 'Unable to load the dashboard.')
        }

        if(!controller.signal.aborted) {
          setDashboardData(response.data);
        }

      } catch (e) {
        if (controller.signal.aborted) {
          return
        }
        const apiError = isAxiosError(e) ? e.response?.data?.message : String(e);
        setError(apiError);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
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
              <span><User size={20} /></span>
              <div><small>Currently signed in as</small><strong>{dashboardData.username}</strong></div>
            </div>
            <div className="stat-card">
              <span><Building2 size={20} /></span>
              <div><small>Total donation centers</small><strong>{dashboardData.totalCenters}</strong></div>
            </div>
            <div className="stat-card">
              <span><FolderTree size={20} /></span>
              <div><small>Categories</small><strong>{dashboardData.categories.length}</strong></div>
            </div>
          </div>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Dashboard Categories</h2>
                <p>Catalog items and their allowed value range.</p>
              </div>
            </div>
            {dashboardData.categories.length === 0 && <Empty title="No categories yet added." />}

            <div className="category-grid">
              {dashboardData.categories.map((categoryList) => (
                <div className="category-block" key={categoryList.name}>
                  <h3>{categoryList.name}</h3>
                  {categoryList.items.length === 0 ? (<p className="note">No items in this category.</p>) : (
                  <ul className="simple-list">
                    {categoryList.items.map((category) => (
                      <li key={category.name}>
                        <span>{category.name}</span>
                        <span className="note">{dollarCurrency.format(category.lowPrice)} – {dollarCurrency.format(category.highPrice)}</span>
                      </li>
                    ))}
                  </ul>
                  )}
                </div>
              ))}
            </div>

            {(dashboardData.totalPages > 1 || page > 1) && (
              <nav className="pagination" aria-label="Dashboard categories">
                <button aria-label="Previous" onClick={() => goToPage(page - 1)} disabled={page === 1}>
                  <ArrowLeft size={17} />
                </button>
                <span>{page} of {dashboardData.totalPages}</span>
                <button aria-label="Next" onClick={() => goToPage(page + 1)} disabled={page === dashboardData.totalPages}>
                  <ArrowRight size={17} />
                </button>
              </nav>
            )}
          </section>
        </>
      )}
    </div>
  )
}
