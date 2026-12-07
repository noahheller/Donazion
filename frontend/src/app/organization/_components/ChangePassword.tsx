'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"
import { LockKeyhole } from 'lucide-react'
import { Alert, Button, Field } from '@/components/ui'

/**
 * Change Organization Password page
 *
 * 1. Sign in with Cognito (username or email + old password) to get fresh ID and access
 *    tokens, and check that the user is in the Organization group. A wrong old password
 *    fails here.
 * 2. POST /organization/changePassword with the ID token in the Authorization header.
 *    The Lambda checks the new password (matches the retyped one, differs from the old one).
 * 3. Change the password with Cognito ChangePassword, using the user's own access token.
 *    Cognito checks the new password against the pool's password policy.
 *
 * Needs these in front/donazion-front/.env.local (values from the CDK stack outputs):
 *   NEXT_PUBLIC_AWS_REGION=us-east-2
 *   NEXT_PUBLIC_USER_POOL_CLIENT_ID=...
 */

const REGION = process.env.NEXT_PUBLIC_AWS_REGION
const CLIENT_ID = process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID

const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a few minutes and try again.'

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

// Cognito limits how many password attempts one user can make in a short time.
// ChangePassword answers with LimitExceededException ("Attempt limit exceeded..."), and
// InitiateAuth answers with NotAuthorizedException ("Password attempts exceeded").
function tooManyAttempts(e: any): boolean {
  const data = e?.response?.data
  return Boolean(data?.__type?.includes('LimitExceededException')
    || data?.message?.includes('attempts exceeded'))
}

// Reads the cognito:groups claim from an ID token
// this function was AI generated to extract group from token
function groupsOf(idToken: string): string[] {
  const payload = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(atob(payload))['cognito:groups'] ?? []
}

export default function ChangePasswordOrganization() {
  const [username, setUsername] = React.useState('')
  const [oldPassword, setOldPassword] = React.useState('')
  const [newPassword, setNewPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')

  const [error, setError] = React.useState('')

  const [success, setSuccess] = React.useState('')

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    // make sure old password correct by signing in to organization 
    let auth
    try {
      auth = await cognito('InitiateAuth', {
        ClientId: CLIENT_ID,
        AuthFlow: 'USER_PASSWORD_AUTH',
        AuthParameters: { USERNAME: username, PASSWORD: oldPassword },
      })
    } catch (e: any) {
      if (tooManyAttempts(e)) {
        setError(TOO_MANY_ATTEMPTS)
      // Cognito answers a wrong username or password with NotAuthorizedException
      } else if (e?.response?.data?.__type?.includes('NotAuthorizedException')) {
        setError('Incorrect username or old password') 
      } else {
        setError(errorMessage(e))
      }
      return
    }

    try {
      const idToken = auth.AuthenticationResult.IdToken
      const accessToken = auth.AuthenticationResult.AccessToken

      if (!groupsOf(idToken).includes('Organization')) {
        setError('This account is not an organization')
        return
      }

      const response = await instance.post('/organization/changePassword',
        { oldPassword, newPassword, confirmPassword },
        { headers: { Authorization: idToken } },
      )

      // The Lambda returns HTTP 200 with { statusCode, message?, error? }
      if (response.data.statusCode !== 200) {
        setError(response.data.error)
        return
      }

      try {
        await cognito('ChangePassword', {
          AccessToken: accessToken,
          PreviousPassword: oldPassword,
          ProposedPassword: newPassword,
        })
      } catch (e: any) {
        if (tooManyAttempts(e)) {
          setError(TOO_MANY_ATTEMPTS)
          return
        }
        // Cognito rejects a password that breaks the pool's policy with InvalidPasswordException,
        // e.g. "Password does not conform to policy: Password must have uppercase characters"
        if (e?.response?.data?.__type?.includes('InvalidPasswordException')) {
          setError(errorMessage(e).replace('Password did not conform with policy: ', ''))
          return
        }
        throw e
      }
      localStorage.setItem('idToken', idToken)   // stay logged in with the fresh token

      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setSuccess('Password changed')
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <section className="panel settings-panel">
      <div className="panel-head">
        <div>
          <h2>Change Organization Password</h2>
          <p>New password: at least 8 characters, with an uppercase letter, a lowercase letter, and a number.</p>
        </div>
        <LockKeyhole />
      </div>
      <form className="stack" onSubmit={changePassword}>
        <Field label="Username or Email" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />
        <Field label="Old Password" type="password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} autoComplete="current-password" required />
        <Field label="New Password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} autoComplete="new-password" required />
        <Field label="Retype New Password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} autoComplete="new-password" required />
        {error && <Alert kind="error">{error}</Alert>}
        {success && <Alert kind="success">{success}</Alert>}
        <div>
          <Button type="submit">Change Password</Button>
        </div>
      </form>
    </section>
  )
}
