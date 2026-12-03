'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"

function errorMessage(e: any): string {
  return e?.response?.data?.message ?? e?.message ?? String(e)
}

export default function AddWishlistItem() {
  const [catItemName, setCatItemName] = React.useState('')
  const [message, setMessage] = React.useState('')

  async function register(e: React.FormEvent) {
    e.preventDefault() // stop browser from built-in form submission (refreshing while register still happening)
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
    <div>
      <h1>Add Wishlist Item</h1>
      <form onSubmit={register}>
        <p>Desired Category Item: <input value={catItemName} onChange={e => setCatItemName(e.target.value)} required /></p>

        <button type="submit">Add to Wishlist</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  )
}
