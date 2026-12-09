'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"
import { ShieldCheck } from 'lucide-react'
import { Alert, Button, Field } from '@/components/ui'

/**
 * Login Organization Center page
 *
 * Signs in with Cognito (username or email + password), checks that the user is
 * in the Organization group, and saves the ID token to localStorage as 'idToken'
 * so other pages can send it in the Authorization header.
 *
 * Needs these in front/donazion-front/.env.local (values from the CDK stack outputs):
 *   NEXT_PUBLIC_AWS_REGION=us-east-2
 *   NEXT_PUBLIC_USER_POOL_CLIENT_ID=...
 */

const REGION = process.env.NEXT_PUBLIC_AWS_REGION
const CLIENT_ID = process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID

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
    return e?.response?.data?.message ?? e?.message ?? String(e) // first check for error in cognito returned response, then other Error objects (like network error), then string as last resort
}

// Reads the cognito:groups claim from an ID token
function groupsOf(idToken: string): string[] {
    const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload))['cognito:groups'] ?? []
}

export default function LoginOrganization({ onLogin }: { onLogin?: () => void }) {
    const [username, setUsername] = React.useState('')
    const [password, setPassword] = React.useState('')
    const [error, setError] = React.useState('')
    const [success, setSuccess] = React.useState('')

    async function login(e: React.FormEvent) {
        e.preventDefault()
        setError('')
        setSuccess('')
        try {
            const result = await cognito('InitiateAuth', {
                ClientId: CLIENT_ID,
                AuthFlow: 'USER_PASSWORD_AUTH',
                AuthParameters: { USERNAME: username, PASSWORD: password },
            })
            const token = result.AuthenticationResult.IdToken

            if (!groupsOf(token).includes('Organization')) {
                setError('This account is not an organization')
                return
            }

            localStorage.setItem('idToken', token)   // so other pages can make authorized API calls
            setSuccess('Successful login')
            onLogin?.()   // let the portal page switch to the signed-in tabs
        } catch (e) {
            setError(errorMessage(e))
        }
    }

    return (
        <div className="login-card">
            <div className="login-icon"><ShieldCheck /></div>
            <span className="eyebrow">Organization</span>
            <h1>Organization Login</h1>
            <form onSubmit={login}>
                <Field label="Username or Email" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />
                <Field label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
                {error && <Alert kind="error">{error}</Alert>}
                {success && <Alert kind="success">{success}</Alert>}
                <Button type="submit">Log In</Button>
            </form>
        </div>
    )
}
