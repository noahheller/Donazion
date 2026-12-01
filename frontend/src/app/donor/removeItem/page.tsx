'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import {isAxiosError} from "axios"
import instance from "../../aws"

interface BoxItem {
    item: string
    price: number
    CategoryItem: {
        name: string
        lowPrice: number
        highPrice: number
    }
}
interface RemoveItemResponse {
    items?: BoxItem[]
    statusCode?: number
    error?: string
    message?: string
}
export default function RemoveItem(){
    const [items, setItems] = React.useState<BoxItem[]>([])
    const [itemName, setItemName] = React.useState('')
    const [loading, setLoading] = React.useState(false)
    const [error, setError] = React.useState('')
    const [success, setSuccess] = React.useState('')
    async function removeItem(event: React.FormEvent<HTMLFormElement>){
      event.preventDefault()
      setError('')
      setSuccess('')
      if (!itemName.trim()){
        setError('Enter an item name')
        return
      }
      try{
        setLoading(true)
        const { data } = await instance.post<RemoveItemResponse>(
        'donor/removeItem',
        {
          items,
          item: itemName.trim(),
        },
      )
      if (!Array.isArray(data.items)){
        setError(data.error || data.message || 'Unable to remove item')
        return
      }
      setItems(data.items)
      setSuccess(`${itemName.trim()} was removed from the box`)
      setItemName('')
      } catch (e: unknown){
        const apiError = isAxiosError<RemoveItemResponse>(e)
          ? e.response?.data
          : undefined
        setError(
            apiError?.error ||
            apiError?.message ||
            (e instanceof Error ? e.message : 'Unable to remove item')
        )
      } finally {
        setLoading(false)
      }
    }
    return (
    <main>
      <h1>Remove Item</h1>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <form onSubmit={removeItem}>
        <label htmlFor="itemName">Item name</label>
        <input
          id="itemName"
          type="text"
          value={itemName}
          onChange={(event) => setItemName(event.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Removing...' : 'Remove Item'}
        </button>
      </form>
      <h2>Items in Box</h2>

      {items.length === 0 ? (
        <p>The box is empty.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.item}>
              {item.item} - ${item.price}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}