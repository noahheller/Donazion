'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { Plus } from 'lucide-react'
import { Button, Message } from '@/components/ui'

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function AddWishlistItem() {
  const [catItemName, setCatItemName] = React.useState('')
  const [message, setMessage] = React.useState('')

  async function register(e: React.FormEvent) {
    e.preventDefault() // stop browser from built-in form submission
    setMessage('')
    try {
        // Get token from local storage
        const token = localStorage.getItem('idToken')
        if (!token) {
            setMessage("Error: Please log in as a donation center first")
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
            setMessage(data.message)                  // "successfully added wishlist item"
        } else {
            setMessage('Error: ' + data.error)
        }
    } catch (e) {
        setMessage('Error: ' + errorMessage(e))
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
        <Message text={message} />
      </form>
    </section>
  )
}
