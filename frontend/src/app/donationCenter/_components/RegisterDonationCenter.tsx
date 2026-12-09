'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'

import axios from "axios"
import instance from "../../aws"
import { Alert, Button, Field } from '@/components/ui'
import type { GeocoderAutocomplete, GeocoderAutocompleteOptions } from '@geoapify/geocoder-autocomplete'
import '@geoapify/geocoder-autocomplete/styles/minimal.css'

/**
 * Register Donation Center page
 *
 * 1. Sign up a Cognito user (username, email, password). The Pre Sign-up trigger
 *    auto-confirms it (no email code) and the Post Confirmation trigger adds it
 *    to the DonationCenter group.
 * 2. Sign in to get an ID token.
 * 3. POST /donationCenter/register with the token in the Authorization header.
 *
 * Needs these in front/donazion-front/.env.local (values from the CDK stack outputs):
 *   NEXT_PUBLIC_AWS_REGION=us-east-2
 *   NEXT_PUBLIC_USER_POOL_CLIENT_ID=...
 *   NEXT_PUBLIC_GEOAPIFY_API_KEY=...   (from https://myprojects.geoapify.com)
 */

const REGION = process.env.NEXT_PUBLIC_AWS_REGION
const CLIENT_ID = process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID
const GEOAPIFY_API_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY ?? ''

// Calls the Cognito User Pools API directly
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

// Looks up the typed address with the Geoapify Geocoding API.
// Returns the best match (with lat/lon and a formatted address), or null if nothing matches well enough.
// The zip code is NOT sent: a wrong zip would steer the search to that zip, and then it would always
// "match". Instead the caller compares the zip of the address that was found with the one typed.
async function verifyAddress(street: string, city: string, state: string, country: string) {
  const params = new URLSearchParams({
    street, city, state, country,
    format: 'json',
    apiKey: GEOAPIFY_API_KEY,
  })
  const response = await axios.get(`https://api.geoapify.com/v1/geocode/search?${params}`)
  const results: any[] = response.data.results ?? []

  const confidenceLevelToAccept = 0.25 //can experiment with this levels
  return results.find(r => r.rank.confidence >= confidenceLevelToAccept) ?? null
}

export default function RegisterDonationCenter({ onRegistered }: { onRegistered?: (message: string) => void }) {
  const [username, setUsername] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')

  const [name, setName] = React.useState('')
  const [street, setStreet] = React.useState('')
  const [city, setCity] = React.useState('')
  const [zipCode, setZipCode] = React.useState('')
  const [state, setState] = React.useState('')
  const [country, setCountry] = React.useState('')

  const [idToken, setIdToken] = React.useState('')   // set once the account exists and is signed in
  const [error, setError] = React.useState('')
  const [success, setSuccess] = React.useState('')

  // Empty <div>s that Geoapify puts its own <input> boxes into
  const streetRef = React.useRef<HTMLDivElement>(null)
  const cityRef = React.useRef<HTMLDivElement>(null)
  const zipRef = React.useRef<HTMLDivElement>(null)
  const stateRef = React.useRef<HTMLDivElement>(null)
  const countryRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    let cancelled = false
    const created: GeocoderAutocomplete[] = []
    const containers = [streetRef.current!, cityRef.current!, zipRef.current!, stateRef.current!, countryRef.current!]

    // Imported here instead of at the top because the library uses `window`,
    // which doesn't exist while Next.js renders the page on the server
    import('@geoapify/geocoder-autocomplete').then(({ GeocoderAutocomplete }) => {
      if (cancelled) return

      // Creates one autocomplete box and keeps its React state in sync with what the user types
      function make(container: HTMLDivElement, options: GeocoderAutocompleteOptions, setValue: (v: string) => void) {
        const ac = new GeocoderAutocomplete(container, GEOAPIFY_API_KEY, {
          skipIcons: true,
          placeholder: ' ',
          ...options,
        })
        ac.on('input', (value: string) => setValue(value))
        created.push(ac)
        return ac
      }

      // No `type` here so suggestions are full addresses with house numbers (e.g. "100 Institute Road"),
      // not just street names. allowNonVerified* keeps a typed number/street even if Geoapify doesn't know it.
      const streetInput = make(containers[0], {
        allowNonVerifiedHouseNumber: true,
        allowNonVerifiedStreet: true,
      }, setStreet)
      const cityInput = make(containers[1], { type: 'city' }, setCity)
      const zipInput = make(containers[2], { type: 'postcode' }, setZipCode)
      const stateInput = make(containers[3], { type: 'state' }, setState)
      const countryInput = make(containers[4], { type: 'country' }, setCountry)

      // setValue() only changes the box, so also update React state
      function fill(ac: GeocoderAutocomplete, setValue: (v: string) => void, value: string | undefined) {
        if (!value) return
        ac.setValue(value)
        setValue(value)
      }

      streetInput.on('select', (street: any) => {
        if (!street) return
        const p = street.properties
        fill(streetInput, setStreet, [p.housenumber, p.street].filter(Boolean).join(' '))
        fill(zipInput, setZipCode, p.postcode?.slice(0, 5))
        fill(cityInput, setCity, p.city)
        fill(stateInput, setState, p.state_code ?? p.state)
        fill(countryInput, setCountry, p.country)
      })

      cityInput.on('select', (city: any) => {
        if (!city) return
        const p = city.properties
        fill(cityInput, setCity, p.city)
        fill(zipInput, setZipCode, p.postcode?.slice(0, 5))
        fill(stateInput, setState, p.state_code ?? p.state)
        fill(countryInput, setCountry, p.country)
      })

      // Picking a zip fills in the city/state/country it belongs to
      zipInput.on('select', (zip: any) => {
        if (!zip) return
        const p = zip.properties
        fill(zipInput, setZipCode, p.postcode?.slice(0, 5))
        fill(cityInput, setCity, p.city)
        fill(stateInput, setState, p.state_code ?? p.state)
        fill(countryInput, setCountry, p.country)
      })

      stateInput.on('select', (state: any) => {
        if (!state) return
        const p = state.properties
        fill(stateInput, setState, p.state_code ?? p.state)
        fill(countryInput, setCountry, p.country)
      })

      countryInput.on('select', (country: any) => {
        if (!country) return
        fill(countryInput, setCountry, country.properties.country)
      })
    })

    return () => {
      cancelled = true
      created.forEach(ac => ac.destroy())
      // React dev mode runs effects twice; remove the inputs so we don't end up with two of each
      containers.forEach(c => { c.innerHTML = '' })
    }
  }, [])

  async function register(e: React.FormEvent) {
    e.preventDefault() // stop browser from built-in form submission (refreshing while register still happening)
    setError('')
    setSuccess('')

    // The Geoapify boxes aren't regular inputs, so `required` doesn't work on them
    if (!street || !city || !zipCode || !state || !country) {
      setError('Please fill in street, city, zip code, state, and country')
      return
    }
    // The Geoapify box has no maxLength/inputMode, so check the format here (the backend wants exactly 5 digits)
    if (!/^\d{5}$/.test(zipCode.trim())) {
      setError('Zip code must be 5 digits')
      return
    }

    try {
      // Check the address and get its coordinates
      const found = await verifyAddress(street, city, state, country)
      // Also require that the street itself was found, not just the city
      if (!found || found.rank.confidence_street_level !== 1) {
        setError('We could not find that address. Please check it and try again.')
        return
      }

      // Geoapify still finds the address when only the zip is wrong, so compare it ourselves.
      // Only the first 5 characters, so "01609" matches "01609-2280". Skipped if Geoapify has no zip for the address.
      if (found.postcode && found.postcode.slice(0, 5) !== zipCode.trim().slice(0, 5)) {
        setError(`The zip code doesn't match that address. Did you mean ${found.postcode.slice(0, 5)}?`)
        return
      }

      // Create the account and sign in (skipped if a previous attempt already did this)
      let token = idToken
      if (!token) {
        await cognito('SignUp', {
          ClientId: CLIENT_ID,
          Username: username,
          Password: password,
          UserAttributes: [{ Name: 'email', Value: email }],
        })
        const result = await cognito('InitiateAuth', {
          ClientId: CLIENT_ID,
          AuthFlow: 'USER_PASSWORD_AUTH',
          AuthParameters: { USERNAME: username, PASSWORD: password },
        })
        token = result.AuthenticationResult.IdToken
        setIdToken(token)
        localStorage.setItem('idToken', token)   // so other pages can make authorized API calls
      }

      const response = await instance.post('/donationCenter/register', {
        name: name,
        location: {
          address: `${street}, ${city}, ${state}`,
          zipCode: zipCode.trim(),
          lat: found.lat,
          lon: found.lon,
        },
      }, {
        headers: { Authorization: token },
      })

      // The Lambda returns HTTP 200 with statusCode 400 for errors it catches itself
      if (response.data.statusCode === 200) {
        setSuccess(response.data.message)
        onRegistered?.(response.data.message)   // let the portal page switch to the signed-in tabs
      } else {
        setError(response.data.error)
      }
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <div className="form-card">
      <h1>Register Donation Center</h1>
      <p>Donors will see your center&apos;s name and address.</p>
      <form onSubmit={register}>
        <h2 className="form-section">Account</h2>
        <div className="two-fields">
          <Field label="Username" value={username} onChange={e => setUsername(e.target.value)} disabled={!!idToken} autoComplete="username" required />
          <Field label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} disabled={!!idToken} autoComplete="email" required />
        </div>
        <Field label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} disabled={!!idToken}
          autoComplete="new-password" hint="(at least 8 characters, with uppercase, lowercase, and a digit)" required />

        <h2 className="form-section">Donation Center</h2>
        <Field label="Donation Center Name" value={name} onChange={e => setName(e.target.value)} required />
        {/* Geoapify puts its own <input> into each .geo-box (position: relative so suggestions line up) */}
        <div className="field"><span>Street</span><div ref={streetRef} className="geo-box" /></div>
        <div className="two-fields">
          <div className="field"><span>City</span><div ref={cityRef} className="geo-box" /></div>
          <div className="field"><span>Zip Code</span><div ref={zipRef} className="geo-box" /></div>
        </div>
        <div className="two-fields">
          <div className="field"><span>State</span><div ref={stateRef} className="geo-box" /></div>
          <div className="field"><span>Country</span><div ref={countryRef} className="geo-box" /></div>
        </div>

        {error && <Alert kind="error">{error}</Alert>}

        {success && <Alert kind="success">{success}</Alert>}
        <Button type="submit">Register</Button>
      </form>
    </div>
  )
}
