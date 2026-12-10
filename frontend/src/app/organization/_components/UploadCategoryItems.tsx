'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"
import { Plus, Trash2, Upload } from 'lucide-react'
import { Alert, Button, Field } from '@/components/ui'

/**
 * Upload Category items page for Organization 
 */

type CategoryItem = {
  name: string
  lowPrice: number
  highPrice: number
}
type Category = {
  name: string
  items: CategoryItem[]
}
type CategoryOption = {
  name: string
}
type CategoriesResponse = {
  categories?: CategoryOption[]
  statusCode?: number
  error?: string
}
type ItemForm = {
  name: string
  lowPrice: string
  highPrice: string
}
function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error ??
      error.response?.data?.message ??
      error.message
    )
  }
  if (error instanceof Error) {
    return error.message
  }
  return String(error)
}
export default function UploadCategoryItems() {
  const [category, setCategory] = React.useState('')
  const [items, setItems] = React.useState<ItemForm[]>([
    { name: '', lowPrice: '', highPrice: ''}
  ])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [categoryOptions, setCategoryOptions] = React.useState<CategoryOption[]>([])

  React.useEffect(() => {
    async function loadCategories() {
      try {
        const { data } = await instance.get<CategoriesResponse>('listCategories') //listCategories is attached to root in front-end
        if (Array.isArray(data.categories)) {
          setCategoryOptions(data.categories)
        } else {
          setError(data.error || 'Unable to load categories')
        }
      } catch {
        setError('Unable to load categories')
      }
    }
    loadCategories()
  }, [])

  function updateItem(
    index: number,
    field: keyof ItemForm,
    value: string
  ) {
    setItems(currentItems =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    )
  }
  function addItemRow() {
    setItems(currentItems => [
      ...currentItems,
      { name: '', lowPrice: '', highPrice: ''}
    ])
  }
  function removeItemRow(index: number) {
    setItems(currentItems => 
      currentItems.filter((_, itemIndex) => itemIndex !== index)
    )
  }
  async function uploadItems(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const categoryName = category.trim()
    if (!categoryName) {
      setError('Category name cannot be empty')
      return
    }
    const parsedItems: CategoryItem[] = []
    for (const item of items) {
      const itemName = item.name.trim()
      const lowPrice = Number(item.lowPrice)
      const highPrice = Number(item.highPrice)
      if (!itemName) {
        setError('Every item must have a name')
        return
      }
      if (item.lowPrice === '' ||item.highPrice === '' ||!Number.isFinite(lowPrice)||!Number.isFinite(highPrice)) {
        setError('Every item must have valid prices')
        return
      }
      if (lowPrice < 0) {
        setError('Low price cannot be negative')
      }
      if (highPrice < lowPrice) {
        setError(`High price for "${itemName}" cannot be lower than low price`)
        return
      }
      parsedItems.push({
        name: itemName,
        lowPrice,
        highPrice
      })
    }
    const names = parsedItems.map(item => item.name.toLowerCase())
    if (new Set(names).size !== names.length) {
      setError('Item names must be unique')
    }
    const token = localStorage.getItem('idToken')
    if (!token){
      setError('Please log in as the organization')
      return
    }
    setSubmitting(false)
    try {
      const response = await instance.post(
        '/organization/uploadCategoryItems',
        {
          category: categoryName,
          items: parsedItems,
        },
        {
          headers: {
            Authorization: token,
          },
        }
      )
      if (response.data.error) {
        setError(`${response.data.error}`)
        return
      }
      setCategories(response.data.categories ?? [])
      setItems([
        {name: '', lowPrice: '', highPrice: ''},
      ])
      setSuccess('Category items uploaded successfully!')
    } catch (error) {
      setError(`${errorMessage(error)}`)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Upload Category Items</h2>
            <p>Add items with their allowed value range to an existing category.</p>
          </div>
          <Upload />
        </div>
        <form className="stack" onSubmit={uploadItems}>
          <label className="field" htmlFor="categoryName">
            <span>Category Name</span>
            <select
              id="categoryName"
              value={category}
              onChange={event => setCategory(event.target.value)}
              disabled={categoryOptions.length === 0}
              required
            >
              <option value="">
                {categoryOptions.length === 0 ? 'There are no categories' : 'Select a category'}
              </option>
              {categoryOptions.map(cat => (
                <option key={cat.name} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </label>
          <h3 className="form-section">Items</h3>
          {items.map((item, index) => (
            <div className="item-row" key={index}>
              <Field
                label="Item Name"
                type="text"
                value={item.name}
                onChange={event =>
                  updateItem(index, 'name', event.target.value)
                }
                required
              />
              <Field
                label="Low Price"
                type="number"
                min="0"
                step="0.01"
                value={item.lowPrice}
                onChange={event =>
                  updateItem(index, 'lowPrice', event.target.value)
                }
                required
              />
              <Field
                label="High Price"
                type="number"
                min="0"
                step="0.01"
                value={item.highPrice}
                onChange={event =>
                  updateItem(index, 'highPrice', event.target.value)
                }
                required
              />
              {items.length > 1 ? (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Remove Item"
                  onClick={() => removeItemRow(index)}
                >
                  <Trash2 size={17} />
                </button>
              ) : <span />}
            </div>
          ))}
          <div className="row-actions">
            <Button variant="ghost" onClick={addItemRow}>
              <Plus size={16} /> Add Another Item
            </Button>
          </div>
          {error && <Alert kind="error">{error}</Alert>}
          {success && <Alert kind="success">{success}</Alert>}
          <div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Uploading...' : 'Upload Items'}
            </Button>
          </div>
        </form>
      </section>

      {categories.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <div><h2>Updated Categories</h2></div>
          </div>
          <div className="category-grid">
            {categories.map(currentCategory => (
              <div className="category-block" key={currentCategory.name}>
                <h3>{currentCategory.name}</h3>
                {currentCategory.items.length === 0 ? (
                  <p className="note">No items.</p>
                ) : (
                  <ul className="simple-list">
                    {currentCategory.items.map(item => (
                      <li key={item.name}>
                        <span>{item.name}</span>
                        <span className="note">${item.lowPrice} - ${item.highPrice}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
