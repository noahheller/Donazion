'use client'
import React from 'react'
import { isAxiosError } from 'axios'
import instance from '../../../aws'
import { Plus } from 'lucide-react'
import { Alert, Button, Field, Empty } from '@/components/ui'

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
  const [categoryItems, setCategoryItems] = React.useState<CategoryItemOption[]>([])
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
    return <p className="loading" role="status">Loading prepared box...</p>
  }
  if (!box) {
    return (
      <div className="stack">
        {error && <Alert kind="error">{error}</Alert>}
        <Empty title="You need a prepared box first.">
          <a className="btn btn-primary" href="#prepare">Prepare a box</a>
        </Empty>
      </div>
    )
  }
  const selectedCategory = categoryItems.find(
    (ci) => ci.name.toLowerCase() === categoryName.trim().toLowerCase(),
  )
  return (
    <div className="builder-grid">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Add Item</h2>
            <p>Donation center: <strong>{box.donationCenter.name}</strong></p>
          </div>
          <Plus />
        </div>
        <form className="stack" onSubmit={addItem}>
          <Field
            label="Category item"
            id="categoryName"
            list="categoryItemOptions"
            autoComplete="off"
            hint="Start typing to see matching items from the value guide."
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            required
          />
          <datalist id="categoryItemOptions">
            {categoryItems.map((ci) => (
              <option key={ci.name} value={ci.name}>
                {ci.name} ({ci.category}) — ${ci.lowPrice}–${ci.highPrice}
              </option>
            ))}
          </datalist>
          <Field
            label="Item name"
            id="itemName"
            value={itemName}
            onChange={(event) => setItemName(event.target.value)}
            required
          />
          <Field
            label="Price"
            id="price"
            type="number"
            hint={
              selectedCategory
                ? `Allowed range: $${selectedCategory.lowPrice} - $${selectedCategory.highPrice}`
                : 'Select a category item to see the allowed price range.'
            }
            min={selectedCategory?.lowPrice ?? 0}
            max={selectedCategory?.highPrice}
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            required
          />
          {error && <Alert kind="error">{error}</Alert>}
          {success && <Alert kind="success">{success}</Alert>}
          <div>
            <Button type="submit" disabled={adding}>
              {adding ? 'Adding...' : 'Add Item'}
            </Button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div><h2>Items in Box</h2></div>
        </div>
        {box.items.length === 0 ? (
          <Empty title="The box is empty." />
        ) : (
          <div className="box-items">
            {box.items.map((boxItem) => (
              <div className="box-item" key={boxItem.item}>
                <div>
                  <strong>{boxItem.item}</strong>
                  <span>{boxItem.CategoryItem.name}</span>
                </div>
                <strong>${boxItem.price}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
