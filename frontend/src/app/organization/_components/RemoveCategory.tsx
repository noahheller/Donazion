'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import instance from "../../aws"
import { FolderMinus } from 'lucide-react'
import { Button, Field, Message } from '@/components/ui'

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
            } else {
                setMessage('Error: ' + data.error)
            }
        } catch (e) {
            setMessage('Error: ' + errorMessage(e))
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
                <Field label="Category name to remove" value={categoryName} onChange={e => setCategoryName(e.target.value)}
                       required/>
                <Message text={message} />
                <div>
                    <Button type="submit" variant="danger">Remove Category</Button>
                </div>
            </form>
        </section>
    )
}
