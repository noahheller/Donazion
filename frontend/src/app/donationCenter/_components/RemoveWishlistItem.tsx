'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { Trash2 } from 'lucide-react'
import { Button, Message } from '@/components/ui'

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function RemoveWishlistItem() {
    const [wlItemName, setWLItemName] = React.useState('')
    const [message, setMessage] = React.useState('')

    async function remove(e: React.FormEvent) {
        e.preventDefault() // stop browser from built-in form submission
        setMessage('')
        try {
            // Get token from local storage
            const token = localStorage.getItem('idToken')
            if (!token) {
                setMessage("Error: Please log in as a donation center first")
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
                setMessage(data.message)                  // "successfully removed wishlist item"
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
        <Message text={message} />
      </form>
    </section>
  )
}
