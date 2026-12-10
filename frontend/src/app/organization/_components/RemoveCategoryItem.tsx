'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"
import { Trash2 } from 'lucide-react'
import { Alert, Button, Field } from '@/components/ui'

const REGION = process.env.NEXT_PUBLIC_AWS_REGION
const CLIENT_ID = process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID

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
    const [categoryItems, setCategoryItems] = React.useState<CategoryItemOption[]>([])
    const [error, setError] = React.useState('')
    const [success, setSuccess] = React.useState('')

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
                setSuccess(body);
            } else {
                setError(body.error)
                return
            }
        } catch (e) {
            setError(errorMessage(e))
        }
    }

    return (
        <section className="panel settings-panel">
            <div className="panel-head">
                <div>
                    <h2>Remove Category Items</h2>
                    <p>This permanently deletes a Category Item</p>
                </div>
                <Trash2 />
            </div>
            <form className="stack" onSubmit={remove}>
                
                <label className="field" htmlFor="categoryItemName">
                    <span>Category item to remove</span>
                    <select
                        id="categoryItemName"
                        value={categoryItemName}
                        onChange={(e) => setCategoryItemName(e.target.value)}
                        disabled={categoryItems.length === 0}
                        required
                    >
                        <option value="">
                        {categoryItems.length === 0 ? 'There are no category items' : 'Select an item'}
                        </option>
                        {categoryItems.map((ci) => (
                        <option key={ci.name} value={ci.name}>
                            {ci.name} ({ci.category}) — ${ci.lowPrice}–${ci.highPrice}
                        </option>
                        ))}
                    </select>
                </label>


                {error && <Alert kind="error">{error}</Alert>}
                {success && <Alert kind="success">{success}</Alert>}
                <div>
                    <Button type="submit" variant="danger">Remove Category Item</Button>
                </div>
            </form>
        </section>
    )
}
