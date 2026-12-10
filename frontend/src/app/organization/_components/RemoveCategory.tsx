'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { FolderMinus } from 'lucide-react'
import { Alert, Button, Field } from '@/components/ui'

interface CategoryOption {
  name: string
}

interface CategoriesResponse {
  categories?: CategoryOption[]
  statusCode?: number
  error?: string
}

function errorMessage(e: any): string {
    return e?.response?.data?.message ?? e?.message ?? String(e)
}

// Reads the cognito:groups claim from an ID token
// this function was AI generated to extract group from token
function groupsOf(idToken: string): string[] {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))['cognito:groups'] ?? []
}

export default function RemoveCategory() {
    const [categoryName, setCategoryName] = React.useState('')
    const [categories, setCategories] = React.useState<CategoryOption[]>([])
    const [error, setError] = React.useState('')
    const [success, setSuccess] = React.useState('')

    React.useEffect(() => {
        async function loadCategories() {
          try {
            const { data } = await instance.get<CategoriesResponse>('listCategories') //listCategories is attached to root in front-end
            if (Array.isArray(data.categories)) {
              setCategories(data.categories)
            } else {
              setError(data.error || 'Unable to load categories')
            }
          } catch {
            setError('Unable to load categories')
          }
        }
        loadCategories()
      }, [])

    async function remove(e: React.FormEvent) {
        e.preventDefault()
        setError('')
        setSuccess('')
        try {
            const token = localStorage.getItem('idToken')
            if (!token) {
                setError("Please log in as the organization first")
                return
            }

            if (!groupsOf(token).includes('Organization')) {
                setError('This account is not an organization ')
                return
            }

            const response = await instance.post(
                '/organization/removeCategory',
                {
                    name: categoryName,
                },
                {
                    headers: {
                        Authorization: token,
                    },
                }
            )


            const data = response.data
            if (data.statusCode === 200) {
                setSuccess(data.message)                  // "successfully deleted"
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
                    <h2>Remove Category</h2>
                    <p>This permanently deletes a Category</p>
                </div>
                <FolderMinus />
            </div>
            <form className="stack" onSubmit={remove}>

                <label className="field" htmlFor="categoryName">
                    <span>Category to remove</span>
                    <select
                        id="categoryName"
                        value={categoryName}
                        onChange={(e) => setCategoryName(e.target.value)}
                        disabled={categories.length === 0}
                        required
                    >
                        <option value="">
                        {categories.length === 0 ? 'There are no categories' : 'Select an item'}
                        </option>
                        {categories.map((cat) => (
                            <option key={cat.name} value={cat.name}>{cat.name}</option>
                        ))}
                    </select>
                </label>

                {error && <Alert kind="error">{error}</Alert>}
                {success && <Alert kind="success">{success}</Alert>}

                <div>
                    <Button type="submit" variant="danger">Remove Category</Button>
                </div>
            </form>
        </section>
    )
}
