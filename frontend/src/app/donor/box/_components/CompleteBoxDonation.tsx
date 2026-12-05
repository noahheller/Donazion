'use client'
import React from 'react'
import { isAxiosError } from 'axios'
import { jsPDF } from 'jspdf'
import instance from '../../../aws'
import { Check, Download, MapPin } from 'lucide-react'
import { Alert, Badge, Button, Empty } from '@/components/ui'

interface BoxItem {
  item: string
  price: number
  CategoryItem: {
    name: string
    lowPrice?: number
    highPrice?: number
  }
}
interface DonationCenter {
  name: string
  location: {
    lat: number
    lon: number
    address: string
    zipCode?: string
  }
}
interface Box {
  donationCenter: DonationCenter
  items: BoxItem[]
  boxPrepared: boolean
}
interface Receipt {
  dateTimeOfDonation: string
  donationCenter: DonationCenter
  items: BoxItem[]
  totalValue: number
}
interface CompleteDonationResponse {
  receipt?: Receipt
  statusCode?: number
  error?: string
  message?: string
}

function isBox(value: unknown): value is Box {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<Box>
  return (
    candidate.boxPrepared === true &&
    typeof candidate.donationCenter?.name === 'string' &&
    Array.isArray(candidate.items)
  )
}

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`
}

// Builds and downloads the PDF documentation of the donation. This function was AI generated.
function downloadReceiptPdf(receipt: Receipt) {
  const doc = new jsPDF()
  const date = new Date(receipt.dateTimeOfDonation)
  let y = 20

  doc.setFontSize(18)
  doc.text('Donazion Donation Receipt', 14, y)
  y += 12

  doc.setFontSize(11)
  doc.text(`Date: ${date.toLocaleString()}`, 14, y)
  y += 7
  doc.text(`Donation center: ${receipt.donationCenter.name}`, 14, y)
  y += 7
  doc.text(`Address: ${receipt.donationCenter.location.address}`, 14, y)
  y += 12

  doc.setFont('helvetica', 'bold')
  doc.text('Item', 14, y)
  doc.text('Category', 100, y)
  doc.text('Value', 180, y, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  y += 2
  doc.line(14, y, 196, y)
  y += 6

  for (const boxItem of receipt.items) {
    if (y > 275) {
      doc.addPage()
      y = 20
    }
    doc.text(doc.splitTextToSize(boxItem.item, 80)[0], 14, y)
    doc.text(doc.splitTextToSize(boxItem.CategoryItem.name, 60)[0], 100, y)
    doc.text(formatMoney(boxItem.price), 180, y, { align: 'right' })
    y += 7
  }

  doc.line(14, y - 4, 196, y - 4)
  y += 2
  doc.setFont('helvetica', 'bold')
  doc.text(`Total value: ${formatMoney(receipt.totalValue)}`, 180, y, { align: 'right' })

  const fileDate = date.toISOString().slice(0, 10)
  doc.save(`donazion-receipt-${fileDate}.pdf`)
}

export default function CompleteBoxDonation() {
  const [box, setBox] = React.useState<Box | null>(null)
  const [boxLoaded, setBoxLoaded] = React.useState(false)
  const [receipt, setReceipt] = React.useState<Receipt | null>(null)
  const [completing, setCompleting] = React.useState(false)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    try {
      const savedBox = window.localStorage.getItem('preparedBox')
      if (savedBox) {
        const parsed: unknown = JSON.parse(savedBox)
        if (isBox(parsed)) {
          setBox(parsed)
        } else {
          setError('The saved box is invalid. Prepare a new box first.')
        }
      }
    } catch {
      setError('Unable to read the saved box. Prepare a new box first.')
    } finally {
      setBoxLoaded(true)
    }
  }, [])

  async function completeDonation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!box?.boxPrepared) {
      setError('Prepare a box before completing a donation.')
      return
    }
    if (box.items.length === 0) {
      setError('Add at least one item before completing the donation.')
      return
    }
    try {
      setCompleting(true)
      const { data } = await instance.post<CompleteDonationResponse>(
        'donor/completeBoxDonation',
        {
          donationCenter: box.donationCenter,
          boxPrepared: box.boxPrepared,
          items: box.items,
        },
      )
      if (data.statusCode && data.statusCode >= 400) {
        setError(data.error || data.message || 'Unable to complete donation')
        return
      }
      if (!data.receipt) {
        setError(data.error || data.message || 'API did not return a receipt')
        return
      }
      // The box has been donated, so it can't be edited or donated again
      window.localStorage.removeItem('preparedBox')
      setBox(null)
      setReceipt(data.receipt)
      downloadReceiptPdf(data.receipt)
    } catch (e: unknown) {
      const apiError = isAxiosError<CompleteDonationResponse>(e)
        ? e.response?.data
        : undefined
      setError(
        apiError?.error ||
          apiError?.message ||
          (e instanceof Error ? e.message : 'Unable to complete donation'),
      )
    } finally {
      setCompleting(false)
    }
  }

  if (!boxLoaded) {
    return <p className="loading" role="status">Loading prepared box...</p>
  }

  if (receipt) {
    return (
      <div className="receipt-page">
        <div className="success-mark"><Check size={32} /></div>
        <Badge>Donation Complete</Badge>
        <p role="status">
          Thank you! Your box was donated to {receipt.donationCenter.name}.
        </p>
        <div className="receipt-card">
          <div className="receipt-top">
            <div>
              <small>Donation receipt</small>
              <strong>donazion</strong>
            </div>
            <div>
              <small>Date</small>
              <strong>{new Date(receipt.dateTimeOfDonation).toLocaleString()}</strong>
            </div>
          </div>
          <div className="receipt-location">
            <MapPin size={19} />
            <div>
              <small>Address</small>
              <strong>{receipt.donationCenter.name}</strong>
              <span>{receipt.donationCenter.location.address}</span>
            </div>
          </div>
          <div className="receipt-lines">
            {receipt.items.map((boxItem) => (
              <div key={boxItem.item}>
                <span>
                  {boxItem.item}
                  <small>{boxItem.CategoryItem.name}</small>
                </span>
                <strong>{formatMoney(boxItem.price)}</strong>
              </div>
            ))}
          </div>
          <div className="receipt-total">
            <span>Total value</span>
            <strong>{formatMoney(receipt.totalValue)}</strong>
          </div>
        </div>
        <div className="receipt-actions">
          <Button onClick={() => downloadReceiptPdf(receipt)}>
            <Download size={18} /> Download PDF Receipt
          </Button>
          <a className="btn btn-secondary" href="#prepare">Prepare another box</a>
        </div>
      </div>
    )
  }

  if (!box) {
    return (
      <div className="stack">
        {error && <Alert kind="error">{error}</Alert>}
        <Empty title="You need a prepared box first.">
          <a className="btn btn-primary" href="#prepare">Prepare a box</a>
        </Empty>
      </div>
    )
  }

  const totalValue = box.items.reduce((sum, boxItem) => sum + boxItem.price, 0)

  return (
    <section className="box-summary complete-panel">
      <div className="box-summary-head">
        <div>
          <div>
            <h2>Complete Box Donation</h2>
            <p>Donation center: <strong>{box.donationCenter.name}</strong></p>
            <p>Address: {box.donationCenter.location.address}</p>
          </div>
        </div>
      </div>
      {error && <Alert kind="error">{error}</Alert>}

      {box.items.length === 0 ? (
        <Empty title="The box is empty.">
          <a className="btn btn-secondary" href="#add">Add items</a>
        </Empty>
      ) : (
        <>
          <div className="box-items">
            {box.items.map((boxItem) => (
              <div className="box-item" key={boxItem.item}>
                <div>
                  <strong>{boxItem.item}</strong>
                  <span>{boxItem.CategoryItem.name}</span>
                </div>
                <strong>{formatMoney(boxItem.price)}</strong>
              </div>
            ))}
          </div>
          <div className="summary-total">
            <span>Total value</span>
            <strong>{formatMoney(totalValue)}</strong>
          </div>
        </>
      )}

      <form onSubmit={completeDonation}>
        <Button type="submit" className="full" disabled={completing || box.items.length === 0}>
          {completing ? 'Completing...' : 'Complete Donation'}
        </Button>
      </form>
    </section>
  )
}
