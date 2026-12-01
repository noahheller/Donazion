'use client'
import React from 'react'
import { isAxiosError } from 'axios'
import instance from '../../aws'

interface BoxItem {
  item: string
  price: number
  CategoryItem: {
    name: string
  }
}
interface Box {
  donationCenter: {
    name: string
    location: {
      lat: number
      lon: number
      address: string
      zipCode?: string
    }
  }
  items: BoxItem[]
  boxPrepared: boolean
}
interface AddItemResponse {
  items?: BoxItem[]
  statusCode?: number
  error?: string
  message?: string
}
function isBox(value: unknown): value is Box {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<Box>
  return (
    candidate.boxPrepared === true &&
    typeof candidate.donationCenter?.name === 'string' &&
    Array.isArray(candidate.items)
  )
}
export default function AddItem() {
  const [box, setBox] = React.useState<Box | null>(null)
  const [boxLoaded, setBoxLoaded] = React.useState(false)
  const [itemName, setItemName] = React.useState('')
  const [categoryName, setCategoryName] = React.useState('')
  const [price, setPrice] = React.useState('')
  const [adding, setAdding] = React.useState(false)
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')
  React.useEffect(() => {
    try {
      const savedBox = window.localStorage.getItem('preparedBox')
      if (savedBox) {
        const parsed: unknown = JSON.parse(savedBox)
        if (isBox(parsed)) {
          setBox(parsed)
        } else {
          setError('The saved box is invalid. Prepare a new box first.')
        }
      }
    } catch {
      setError('Unable to read the saved box. Prepare a new box first.')
    } finally {
      setBoxLoaded(true)
    }
  }, [])
  async function addItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (!box?.boxPrepared) {
      setError('Prepare a box before adding items.')
      return
    }
    const trimmedItemName = itemName.trim()
    const trimmedCategoryName = categoryName.trim()
    const numericPrice = Number(price)
    if (!trimmedItemName || !trimmedCategoryName || price === '' ||
        !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Enter an item name, category, and valid price.')
      return
    }
    const item: BoxItem = {
      item: trimmedItemName,
      price: numericPrice,
      CategoryItem: { name: trimmedCategoryName },
    }
    try {
      setAdding(true)
      const { data } = await instance.post<AddItemResponse>(
        'donor/addItem',
        {
          donationCenter: box.donationCenter,
          boxPrepared: box.boxPrepared,
          items: box.items,
          item,
        },
      )
      if (data.statusCode && data.statusCode >= 400) {
        setError(data.error || 'Unable to add item')
        return
      }
      if (!Array.isArray(data.items)) {
        setError(data.error || data.message || 'API did not return the updated box')
        return
      }
      const updatedBox = { ...box, items: data.items }
      window.localStorage.setItem('preparedBox', JSON.stringify(updatedBox))
      setBox(updatedBox)
      setItemName('')
      setCategoryName('')
      setPrice('')
      setSuccess(`${trimmedItemName} was added to the box.`)
    } catch (e: unknown) {
      const apiError = isAxiosError<AddItemResponse>(e)
        ? e.response?.data
        : undefined
      setError(
        apiError?.error ||
          apiError?.message ||
          (e instanceof Error ? e.message : 'Unable to add item'),
      )
    } finally {
      setAdding(false)
    }
  }
  if (!boxLoaded) {
    return <p role="status">Loading prepared box...</p>
  }
  if (!box) {
    return (
      <main>
        <h1>Add Item</h1>
        {error && <p role="alert">{error}</p>}
        <p>
          You need a prepared box first.{' '}
          <a href="/donor/prepareBox">Prepare a box</a>
        </p>
      </main>
    )
  }
  return (
    <main>
      <h1>Add Item</h1>
      <p>Donation center: {box.donationCenter.name}</p>
      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}
      <form onSubmit={addItem}>
        <div>
          <label htmlFor="itemName">Item name</label>
          <input
            id="itemName"
            value={itemName}
            onChange={(event) => setItemName(event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="categoryName">Category item</label>
          <input
            id="categoryName"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="price">Price</label>
          <input
            id="price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
          />
        </div>
        <button type="submit" disabled={adding}>
          {adding ? 'Adding...' : 'Add Item'}
        </button>
      </form>

      <h2>Items in Box</h2>
      {box.items.length === 0 ? (
        <p>The box is empty.</p>
      ) : (
        <ul>
          {box.items.map((boxItem) => (
            <li key={boxItem.item}>
              {boxItem.item} — ${boxItem.price} ({boxItem.CategoryItem.name})
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}