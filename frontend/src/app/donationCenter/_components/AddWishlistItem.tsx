'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { Plus } from 'lucide-react'
import { Field, Alert, Button } from '@/components/ui'

interface CategoryItemOption {
  name: string
  category: string
  lowPrice: number
  highPrice: number
}
interface CategoryItemsResponse {
  categoryItems?: CategoryItemOption[]
  statusCode?: number
  error?: string
}

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function AddWishlistItem() {
  const [categoryItems, setCategoryItems] = React.useState<CategoryItemOption[]>([])
  const [catItemName, setCatItemName] = React.useState('')
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')

  React.useEffect(() => {
    async function loadCategoryItems() {
      try {
        const { data } = await instance.get<CategoryItemsResponse>('listCategoryItems') //listCategoryItems is attached to root in front-end
        if (Array.isArray(data.categoryItems)) {
          setCategoryItems(data.categoryItems)
        } else {
          setError(data.error || 'Unable to load category items')
        }
      } catch {
        setError('Unable to load category items')
      }
    }
    loadCategoryItems()
  }, [])

  async function addToWishlist(e: React.FormEvent) {
    e.preventDefault() // stop browser from built-in form submission
    setError('')
    setSuccess('')
    try {
        // Get token from local storage
        const token = localStorage.getItem('idToken')
        if (!token) {
            setError("Please log in as a donation center first")
            return
        }

        const response = await instance.post('/donationCenter/addWishlistItem', {
            catItemName: catItemName
        }, {
            headers: { Authorization: token },
        })

        // The Lambda returns HTTP 200 with statusCode 400 for errors it catches itself
        const data = response.data
        if (data.statusCode === 200) {
            setSuccess(data.message)                  // "successfully added wishlist item"
        } else {
            setError(data.error)
        }
    } catch (e) {
        setError(errorMessage(e))
    }
  }

  return (
    <section className="panel settings-panel">
      <div className="panel-head">
        <div>
          <h2>Add Wishlist Item</h2>
          <p>Use the exact item name from the organization&apos;s value guide.</p>
        </div>
        <Plus />
      </div>
      <form className="stack" onSubmit={addToWishlist}>
        <Field
          label="Category item"
          id="categoryName"
          list="categoryItemOptions"
          autoComplete="off"
          hint="Start typing to see potential items from organization's value guide."
          value={catItemName}
          onChange={(event) => setCatItemName(event.target.value)}
          required
        />
        <datalist id="categoryItemOptions">
          {categoryItems.map((ci) => (
            <option key={ci.name} value={ci.name}>
              {ci.name} ({ci.category}) — ${ci.lowPrice}–${ci.highPrice}
            </option>
          ))}
        </datalist>
        <Button type="submit">Add to Wishlist</Button>

        {error && <Alert kind="error">{error}</Alert>}
        {success && <Alert kind="success">{success}</Alert>}
      </form>
    </section>
  )
}
