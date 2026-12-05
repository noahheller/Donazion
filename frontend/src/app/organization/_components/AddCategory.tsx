'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"
import { FolderPlus } from 'lucide-react'
import { Button, Field, Message } from '@/components/ui'

/** 
 * Add Category page for the organization.
 * The required fields for adding a category are:
 * - Category Name (must be unique)
 * 
*/
type Category = {
  name: string
  items: {
    name: string
    lowPrice: number
    highPrice: number
  }[]
}
function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.error ??
      error.response?.data?.message ??
      error.message
    )
  }
  if (error instanceof Error){
    return error.message
  }
  return String(error)
}
export default function AddCategory() {
  const [name, setName] = React.useState('')
  const [message, setMessage] = React.useState('')
  const [categories, setCategories] = React.useState<Category[]>([])
  const [submitting, setSubmitting] = React.useState(false)
  async function addCategory(event: React.FormEvent) {
    event.preventDefault()
    setMessage('')
    const categoryName = name.trim()
    if (!categoryName) {
      setMessage("Error: Category name can't be empty")
      return
    }
    const token = localStorage.getItem('idToken')
    if (!token) {
      setMessage("Error: Please log in as organization first")
      return
    }
    setSubmitting(true)
    try {
      const response = await instance.post(
        '/organization/addCategory',
        {name: categoryName},
        {
          headers: {
            Authorization: token,
          }
        }
      )
      if (response.data.error){
        setMessage(`Error: ${response.data.error}`)
        return
      }
      setCategories(response.data.categories ?? [])
      setName('')
      setMessage(`Category "${categoryName}" added successfully`)
    } catch (error) {
      setMessage(`Error: ${errorMessage(error)}`)
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <section className="panel settings-panel">
      <div className="panel-head">
        <div>
          <h2>Add Category</h2>
          <p>Category names must be unique.</p>
        </div>
        <FolderPlus />
      </div>
      <form className="stack" onSubmit={addCategory}>
        <Field
          label="Category Name"
          type="text"
          value = {name}
          onChange={event => setName(event.target.value)}
          required
        />
        <Message text={message} />
        <div>
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Adding...': 'Add Category'}
          </Button>
        </div>
      </form>

      {categories.length > 0 && (
        <div className="result-block">
          <h3>Categories</h3>
          <ul className="simple-list">
            {categories.map(category => (
              <li key={category.name}>
                <span>{category.name}</span>
                <span className="note">{category.items.length} items</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
