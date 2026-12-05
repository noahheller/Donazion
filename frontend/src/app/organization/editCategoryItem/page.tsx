'use client'
import React from 'react'

import { isAxiosError } from "axios"
import instance from "../../aws"

interface CategoryItem {
  name: string
  lowPrice: number
  highPrice: number
}

interface Category {
  name: string
  items: CategoryItem[]
}

const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
})

interface ResponsePayload {
  statusCode: number,
  message? : string,
  error?: string
}

interface CategoryItemEdit {
  category: string
  name: string
  originalName: string
  lowPrice: number
  highPrice: number
}

export default function EditCategoryItem() {
    const [category, setCategories] = React.useState<Category[] | null>(null)
    const [error, setError] = React.useState('')
    const [edit, setEdit] = React.useState<CategoryItemEdit | null>(null)
    const [saving, setSaving] = React.useState(false)
    const [editError, setEditError] = React.useState('')
    const [editSuccess, setEditSuccess] = React.useState('')

    function startEdit(category: string, item: CategoryItem) {
        setEdit({
            category,
            name: item.name,
            originalName: item.name,
            lowPrice: item.lowPrice,
            highPrice: item.highPrice })
        setEditError('')
        setEditSuccess('')
    }

    async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!edit || saving) return
        setEditError('')
        const lowPrice = edit.lowPrice
        const highPrice = edit.highPrice
        if (lowPrice >= highPrice || lowPrice < 0 || highPrice < 0) {
            setEditError('Enter a valid price range with 0 ≤ low price ≤ high price.')
            return
        }

        setSaving(true)
        setEditSuccess('')
        try {
            const token = localStorage.getItem('idToken')
            if (!token) {
                setEditError('Need organization access to edit category items')
                return
            }
            const { data } = await instance.post<{category: Category[]} & ResponsePayload>(
                'organization/editCategoryItem',
                {
                    category: edit.category,
                    originalName: edit.originalName,
                    item: { name: edit.name, lowPrice, highPrice }
                },
                { headers: { Authorization: token } }
            )
            if (data.error || (data.statusCode ?? 200) >= 400) {
                setEditError(data.error ?? data.message ?? 'Unable to save edit.')
                return
            }
            setCategories(data.category)
            setEdit(null)
            setEditSuccess(`Successfully updated ${edit.name}`)
        } catch (e) {
            const responsePayload = isAxiosError<ResponsePayload>(e) ? e.response?.data : undefined
            setEditError(responsePayload?.error ?? responsePayload?.message ?? 'Unable to save edit.')
        } finally {
            setSaving(false)
        }
    }

    React.useEffect(() => {
        const controller = new AbortController()
        async function loadCategories() {
            try {
                const token = localStorage.getItem('idToken')
                if(!token) {
                    const responsePayload: ResponsePayload = {
                        statusCode: 401,
                        message: 'Unauthorized'
                    }
                    setError('Need organization access to edit category items')
                    return responsePayload
                }
                const {data }= await instance.post<{ categories: Category[] } & ResponsePayload>(
                    'organization/showDashboard',
                    {},
                    { headers: { Authorization: token }, signal: controller.signal },
                )
                if(data.error || (data.statusCode ?? 200) >= 400 || !Array.isArray(data.categories)) {
                    throw new Error(data.error ?? data.message ?? 'Unable to load categories.')
                }
                if (!controller.signal.aborted) setCategories(data.categories)
            } catch (e) {
            if (controller.signal.aborted) return
            const responsePayload = isAxiosError<ResponsePayload>(e) ? e.response?.data : undefined
            setError(responsePayload?.error ?? responsePayload?.message ??
              (e instanceof Error ? e.message : 'Unable to load categories.'))
            }
        }
        void loadCategories()
        return () => controller.abort()
    }, [])

    return (
        <main>
            <h1>Edit Category Item</h1>
            {error && <p role="alert">{error}</p>}
            {!category && !error && <p>Loading categories...</p>}
            {editSuccess && <p role="alert">{editSuccess}</p>}
            {category?.length === 0 && <p>No categories yet.</p>}

            {category?.map((category) => (
                <div key = {category.name}>
                    <h2>{category.name}</h2>
                    {category.items.length === 0 ? (
                        <p>No items in this category.</p>
                    ) : (
                        <ul>
                            {category.items.map((item) => (
                                <li key={item.name}>
                                    {item.name} : {currency.format(item.lowPrice)} - {currency.format(item.highPrice)}
                                    {' '}
                                    {edit?.category === category.name && edit.originalName === item.name ? (
                                        <form onSubmit={saveEdit}>
                                            <label>
                                                Item Name{' '}
                                            </label>
                                            <input
                                                type="text"
                                                value={edit.name}
                                                required
                                                disabled={saving}
                                                onChange={event => setEdit({...edit, name: event.target.value})}
                                            />
                                            <label>
                                                Low price {' '}
                                                <input type="number" min="0" step="any" required disabled={saving}
                                                    value={edit.lowPrice}
                                                    onChange={event => setEdit({...edit, lowPrice: parseFloat(event.target.value) || 0})}
                                                />
                                            </label> {' '}
                                            <label>
                                                High price {' '}
                                                <input type="number" min="0" step="any" required disabled={saving}
                                                    value={edit.highPrice}
                                                    onChange={event => setEdit({...edit, highPrice: parseFloat(event.target.value) || 0})}
                                                />
                                            </label> {' '}
                                            <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>{' '}
                                            <button type="button" disabled={saving} onClick={() => setEdit(null)}>Cancel</button>
                                            {editError && <p role="alert">{editError}</p>}
                                        </form>
                                    ) : (
                                        <button type="button" disabled={saving} onClick={() => startEdit(category.name, item)}>
                                            Edit
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            ))}
        </main>
    )
}

