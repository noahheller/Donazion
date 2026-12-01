'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"

const REGION = process.env.NEXT_PUBLIC_AWS_REGION
const CLIENT_ID = process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID

interface DonationCenter {
    name: string
    location: { lat: number, lon: number, address: string, zipCode: string }
}

// Calls the Cognito User Pools API directly (the app client has no secret)
async function cognito(action: string, body: object) {
    const response = await axios.post(`https://cognito-idp.${REGION}.amazonaws.com/`, body, {
        headers: {
            'Content-Type': 'application/x-amz-json-1.1',
            'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
        },
    })
    return response.data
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

export default function RemoveCategoryItem() {
    const [categoryItemName, setCategoryItemName] = React.useState('')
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
                '/organization/removeCategoryItem',
                {
                    name: categoryItemName,
                },
                {
                    headers: {
                        Authorization: token,
                    },
                }
            )


            // The Lambda returns HTTP 200 with { statusCode, body } where body is a JSON string
            const body = JSON.parse(response.data.body)
            if (response.data.statusCode === 200) {
                setMessage(body);
            } else {
                setMessage('Error: ' + body.error)
                return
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
                <p>Category Item name<input value={categoryItemName} onChange={e => setCategoryItemName(e.target.value)}
                                            required/></p>
                <button type="submit">Remove Category Item</button>
            </form>
            {message && <p>{message}</p>}
        </div>
    )
}
