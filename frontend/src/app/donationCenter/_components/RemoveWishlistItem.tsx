'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { Trash2 } from 'lucide-react'
import { Alert, Button } from '@/components/ui'

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function RemoveWishlistItem() {
    const [wlItemName, setWLItemName] = React.useState('')
    const [wishlist, setWishlist] = React.useState<string[]>([])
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
            '/donationCenter/listWishlist',
            {},
            { headers: { Authorization: token } },
          )
          if (data.statusCode === 200 && Array.isArray(data.wishlist)) {
            setWishlist(data.wishlist)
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
              setWishlist((prev) => prev.filter((name) => name !== wlItemName))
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
          <p>Enter the name of an item that is on your wish list.</p>
        </div>
        <Trash2 />
      </div>
      <form className="stack" onSubmit={remove}>
        <div className="inline-add">
          <input aria-label="Wishlist Item" placeholder="Wishlist Item, e.g. Winter coat"
            value={wlItemName} onChange={e => setWLItemName(e.target.value)} required />
          <Button type="submit" variant="secondary">Remove from Wishlist</Button>
        </div>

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
            {wishlist.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
        <div>
          <Button type="submit" variant="secondary" disabled={wishlist.length === 0}>
            Remove from Wishlist
          </Button>
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        {success && <Alert kind="success">{success}</Alert>}
      </form>
    </section>
  )
}
