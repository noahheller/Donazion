'use client'
import React from 'react'
import { CircleCheck, PackageCheck, Plus, Trash2 } from 'lucide-react'
import { useHashTab } from '@/lib/useHashTab'
import { Tabs } from '@/components/ui'
import PrepareBox from './_components/PrepareBox'
import AddItem from './_components/AddItem'
import RemoveItem from './_components/RemoveItem'
import CompleteBoxDonation from './_components/CompleteBoxDonation'

const TABS = ['prepare', 'add', 'remove', 'complete'] as const

export default function DonationBoxPage() {
  const [tab, selectTab] = useHashTab(TABS, 'prepare')

  return (
    <main className="workspace">
      <div className="workspace-head">
        <div>
          <span className="eyebrow">Donate</span>
          <h1>Your donation box</h1>
          <p>Prepare a box for a donation center, add items, then complete the donation.</p>
        </div>
      </div>
      <div className="dash-tabs">
        <Tabs
          value={tab}
          onChange={selectTab}
          options={[
            { value: 'prepare', label: '1. Prepare box', icon: <PackageCheck size={16} /> },
            { value: 'add', label: '2. Add items', icon: <Plus size={16} /> },
            { value: 'remove', label: 'Remove items', icon: <Trash2 size={16} /> },
            { value: 'complete', label: '3. Complete donation', icon: <CircleCheck size={16} /> },
          ]}
        />
      </div>

      {tab === 'prepare' && <PrepareBox />}
      {tab === 'add' && <AddItem />}
      {tab === 'remove' && <RemoveItem />}
      {tab === 'complete' && <CompleteBoxDonation />}
    </main>
  )
}
