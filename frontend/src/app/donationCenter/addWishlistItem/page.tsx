'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"

const ITEM_DNE = "Database error: Cannot add or update a child row: a foreign key constraint fails (`calc`.`WishlistItems`, CONSTRAINT `WishlistItems_ibfk_1` FOREIGN KEY (`categoryItemName`) REFERENCES `CategoryItems` (`name`))"
const DUPLICATE_ENTRY = "Database error: Duplicate entry"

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
        // if (response.data.statusCode === 200) {
        //     setMessage(response.data.message)
        // } else {
        //     setMessage('Error: ' + response.data.error)
        // }

        const data = response.data
        if (data.statusCode === 200) {
            setMessage(data.message)                  // "successfully added wishlist item"
        } else if (String(data.error).includes(ITEM_DNE)) {
            setMessage('Error: Please enter valid category item')
        } else if (String(data.error).includes(DUPLICATE_ENTRY)) {
            setMessage('Error: Item already in wishlist')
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
