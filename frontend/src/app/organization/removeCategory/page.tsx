'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

//import axios from "axios"
import instance from "../../aws"

//const REGION = process.env.NEXT_PUBLIC_AWS_REGION
const CATEGORY_NOT_EMPTY = 'Database error: Cannot delete or update a parent row: a foreign key constraint fails'

function errorMessage(e: any): string {
    return e?.response?.data?.message ?? e?.message ?? String(e)
}

// Reads the cognito:groups claim from an ID token
// this function was AI generated to extract group from token
function groupsOf(idToken: string): string[] {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))['cognito:groups'] ?? []
}

export default function RemoveCategoryItem() {
    const [categoryName, setCategoryName] = React.useState('')
    const [message, setMessage] = React.useState('')

    async function remove(e: React.FormEvent) {
        e.preventDefault()
        setMessage('')
        try {
            const token = localStorage.getItem('idToken')
            if (!token) {
                setMessage("Error: Please log in as organization first")
                return
            }

            if (!groupsOf(token).includes('Organization')) {
                setMessage('Error: this account is not an Organization ')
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
                setMessage(data.message)                  // "successfully deleted"
            } else if (String(data.error).includes(CATEGORY_NOT_EMPTY)) {
                setMessage('Error: Category contains items')
            } else {
                setMessage('Error: ' + data.error)
            }
        } catch (e) {
            setMessage('Error: ' + errorMessage(e))
        }
    }

    return (
        <div>
            <h1>Remove CategoryItems</h1>
            <p>This permanently deletes a Category Item </p>
            <form onSubmit={remove}>
                <p>Category name to remove<input value={categoryName} onChange={e => setCategoryName(e.target.value)}
                                            required/></p>
                <button type="submit">Remove Category</button>
            </form>
            {message && <p>{message}</p>}
        </div>
    )
}
