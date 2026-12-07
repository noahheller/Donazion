'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { Plus } from 'lucide-react'
import { Alert, Button } from '@/components/ui'

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function AddWishlistItem() {
  const [catItemName, setCatItemName] = React.useState('')
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')

  async function register(e: React.FormEvent) {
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
      <form className="stack" onSubmit={register}>
        <div className="inline-add">
          <input aria-label="Desired Category Item" placeholder="Desired Category Item, e.g. Winter coat"
            value={catItemName} onChange={e => setCatItemName(e.target.value)} required />
          <Button type="submit">Add to Wishlist</Button>
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        {success && <Alert kind="success">{success}</Alert>}
      </form>
    </section>
  )
}
