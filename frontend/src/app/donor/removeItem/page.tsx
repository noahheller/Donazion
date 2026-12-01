'use client'                     // NEED THIS to be able to embed HTML in TSX file
import React from 'react'
import {isAxiosError} from "axios"
import instance from "../../aws"

interface BoxItem { // interface for an item in the box
    item: string
    price: number
    CategoryItem: {
        name: string
        lowPrice?: number
        highPrice?: number
    }
}
interface Box {
    donationCenter: {
        name: string
        location: {
            lat: number
            lon: number
            address: string
            zipCode?: string
        }
    }
    items: BoxItem[]
    boxPrepared: boolean
}
interface RemoveItemResponse { // interface for the response from the server when removing an item
    items?: BoxItem[]
    statusCode?: number
    error?: string
    message?: string
}
function isBox(value: unknown): value is Box { // type guard function to check if value is a Box
    if (typeof value !== 'object' || value === null) return false // check if value is an object and not null

    const candidate = value as Partial<Box> // cast value to Partial<Box> to check its properties
    return (
        candidate.boxPrepared === true && // check if boxPrepared is true
        typeof candidate.donationCenter?.name === 'string' &&
        Array.isArray(candidate.items) // check if items is an array
    ) // return true if all checks pass, otherwise return false
}
export default function RemoveItem(){ // React component for removing an item from a box
    const [box, setBox] = React.useState<Box | null>(null)
    const [boxLoaded, setBoxLoaded] = React.useState(false)
    const [itemName, setItemName] = React.useState('') // for the item name input field
    const [loading, setLoading] = React.useState(false)
    const [error, setError] = React.useState('') // for error message
    const [success, setSuccess] = React.useState('') // for success message

    React.useEffect(() => { // useEffect hook to load the prepared box from localStorage when the component mounts
      try {
        const savedBox = window.localStorage.getItem('preparedBox') // get the saved box from localStorage
        if (!savedBox) {
          setError('Prepare a box before removing items.') // set the error message if there is no saved box
          return
        }

        const parsed: unknown = JSON.parse(savedBox)
        if (!isBox(parsed)) {
          setError('The saved box is invalid. Prepare a new box first.')
          return
        }

        setBox(parsed)
      } catch {
        setError('Unable to read the saved box. Prepare a new box first.') // set the error message if there is an error reading the saved box
      } finally {
        setBoxLoaded(true) // set boxLoaded to true after attempting to load the box, regardless of success or failure
      }
    }, []) // empty dependency array means this effect runs only once when the component mounts

    async function removeItem(event: React.FormEvent<HTMLFormElement>){ // type for the event parameter
      event.preventDefault()
      setError('') // clear error message
      setSuccess('') // clear success message
      if (!box?.boxPrepared) {
        setError('Prepare a box before removing items.')
        return
      }
      if (!itemName.trim()){
        setError('Enter an item name') // trim() removes whitespace from both ends of a string
        return
      }
      try{
        setLoading(true) // set loading to true while waiting for the response
        const { data } = await instance.post<RemoveItemResponse>( // makes a POST request to the server
        'donor/removeItem',
        {
          items: box.items,
          item: itemName.trim(),
        },
      )
      if (data.statusCode && data.statusCode >= 400) {
        setError(data.error || 'Unable to remove item')
        return
      }
      if (!Array.isArray(data.items)){
        setError(data.error || data.message || 'Unable to remove item') // if the response is not an array, set the error message
        return
      }
      const updatedBox = { ...box, items: data.items } // create a new box object with the updated items array
      window.localStorage.setItem('preparedBox', JSON.stringify(updatedBox)) // save the updated box to localStorage
      setBox(updatedBox)
      setSuccess(`${itemName.trim()} was removed from the box`) // set the success message
      setItemName('')
      } catch (e: unknown){
        const apiError = isAxiosError<RemoveItemResponse>(e) // check if the error is an AxiosError and extract the response data if it exists
          ? e.response?.data
          : undefined
        setError(
            apiError?.error ||
            apiError?.message ||
            (e instanceof Error ? e.message : 'Unable to remove item') // set the error message based on the type of error
        )
      } finally {
        setLoading(false)
      }
    }

    if (!boxLoaded) {
      return <p role="status">Loading prepared box...</p> // show a loading message while the box is being loaded
    }

    if (!box) {
      return (
        <main>
          <h1>Remove Item</h1>
          {error && <p role="alert">{error}</p>}
          <p>
            <a href="/donor/prepareBox">Prepare a box</a> before removing items.
          </p>
        </main>
      )
    }

    return (
    <main>
      <h1>Remove Item</h1>
      <p>Donation center: {box.donationCenter.name}</p>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <form onSubmit={removeItem}>
        <label htmlFor="itemName">Item name</label>
        <input
          id="itemName"
          type="text"
          value={itemName}
          onChange={(event) => setItemName(event.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Removing...' : 'Remove Item'}
        </button>
      </form>
      <h2>Items in Box</h2>

      {box.items.length === 0 ? (
        <p>The box is empty.</p>
      ) : (
        <ul>
          {box.items.map((item) => (
            <li key={item.item}>
              {item.item} - ${item.price}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}