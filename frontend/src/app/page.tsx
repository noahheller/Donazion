'use client'
import React from 'react'
import { ArrowRight, List, MapIcon, Search } from 'lucide-react'
import { useHashTab } from '@/lib/useHashTab'
import { Tabs } from '@/components/ui'
import ListDonationCenters from './_components/ListDonationCenters'
import ListDonationCentersByWish from './_components/ListDonationCentersByWish'
import MapDonationCenters from './_components/MapDonationCenters'

const TABS = ['all', 'wish', 'map'] as const


export default function Home() {
  const [tab, selectTab] = useHashTab(TABS, 'all')

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <h1>Find a donation center near you</h1>
          <p>
            Browse registered centers, search by an item on their wish list, or
            see them on a map. Then prepare a box of items to donate.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="/donor/box/#prepare">
              Prepare a box <ArrowRight size={17} />
            </a>
          </div>
        </div>
        <div className="hero-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/heineman.webp" alt="Portrait of Heineman" />
        </div>
      </section>

      <section className="section centers-section" id="centers">
        <div className="section-head">
          <div>
            <h2>Donation centers</h2>
          </div>
          <Tabs
            value={tab}
            onChange={selectTab}
            options={[
              { value: 'all', label: 'All centers', icon: <List size={17} /> },
              { value: 'wish', label: 'Search by wishlist', icon: <Search size={17} /> },
              { value: 'map', label: 'Map', icon: <MapIcon size={17} /> },
            ]}
          />
        </div>
        <div className="section-body">
          {tab === 'all' && <ListDonationCenters />}
          {tab === 'wish' && <ListDonationCentersByWish />}
          {tab === 'map' && <MapDonationCenters />}
        </div>
      </section>
    </main>
  )
}
