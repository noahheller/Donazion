'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { Trash2 } from 'lucide-react'
import { Alert, Button } from '@/components/ui'

interface WishlistItem {
  name: string
  category: string
  lowPrice: number
  highPrice: number
}

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function RemoveWishlistItem() {
    const [wlItemName, setWLItemName] = React.useState('')
    const [wishlist, setWishlist] = React.useState<WishlistItem[]>([])
    const [error, setError] = React.useState('')
    const [success, setSuccess] = React.useState('')

    React.useEffect(() => {
      async function loadWishlist() {
        try {
          const token = localStorage.getItem('idToken')
          if (!token) {
            setError('Please log in as a donation center first')
            return
          }
          const { data } = await instance.post(
            'listWishlistItems',
            {},
            { headers: { Authorization: token } },
          )
          if (data.statusCode === 200 && Array.isArray(data.wishlistItems)) {
            setWishlist(data.wishlistItems)
          } else {
            setError(data.error || 'Unable to load wishlist')
          }
        } catch (e) {
          setError(errorMessage(e))
        }
      }
      loadWishlist()
    }, [])

    async function remove(e: React.FormEvent) {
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

            const response = await instance.post('/donationCenter/removeWishlistItem', {
                wlItemName: wlItemName
            }, {
                headers: { Authorization: token },
            })

            // The Lambda returns HTTP 200 with statusCode 400 for errors it catches itself
            const data = response.data
            if (data.statusCode === 200) {
              setSuccess(data.message)                  // "successfully removed wishlist item"
              setWishlist((prev) => prev.filter((wi) => wi.name !== wlItemName))
              setWLItemName('')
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
          <h2>Remove Wishlist Item</h2>
          <p>Choose an item on your wishlist to remove.</p>
        </div>
        <Trash2 />
      </div>
      <form className="stack" onSubmit={remove}>

        <label className="field" htmlFor="wlItemName">
          <span>Wishlist item</span>
          <select
            id="wlItemName"
            value={wlItemName}
            onChange={(e) => setWLItemName(e.target.value)}
            disabled={wishlist.length === 0}
            required
          >
            <option value="">
              {wishlist.length === 0 ? 'Your wishlist is empty' : 'Select an item'}
            </option>
            {wishlist.map((wi) => (
              <option key={wi.name} value={wi.name}>{wi.name} ({wi.category})</option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="secondary" disabled={wishlist.length === 0}>
          Remove from Wishlist
        </Button>

        {error && <Alert kind="error">{error}</Alert>}
        {success && <Alert kind="success">{success}</Alert>}
      </form>
    </section>
  )
}
