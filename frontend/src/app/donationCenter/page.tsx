'use client'
import React from 'react'
import { ChartBar, LogIn, LogOut, Package, Plus, Settings, Trash2, UserPlus } from 'lucide-react'
import { getSession, signOut, usernameOf } from '@/lib/auth'
import { useSession } from '@/lib/useSession'
import { useHashTab } from '@/lib/useHashTab'
import { Alert, Button, Tabs } from '@/components/ui'
import LoginDonationCenter from './_components/LoginDonationCenter'
import RegisterDonationCenter from './_components/RegisterDonationCenter'
import ShowDashboard from './_components/ShowDashboard'
import ListInventory from './_components/ListInventory'
import AddWishlistItem from './_components/AddWishlistItem'
import RemoveWishlistItem from './_components/RemoveWishlistItem'
import RemoveDonationCenter from './_components/RemoveDonationCenter'

const SIGNED_OUT_TABS = ['login', 'register'] as const
const SIGNED_IN_TABS = ['dashboard', 'listInventory', 'addWishlistItem', 'removeWishlistItem', 'remove'] as const

const SIGNED_IN_INFO: Record<(typeof SIGNED_IN_TABS)[number], { label: string; icon: React.ReactNode }> = {
  dashboard: { label: 'Dashboard', icon: <ChartBar size={16} /> },
  listInventory: { label: 'Inventory', icon: <Package size={16} /> },
  addWishlistItem: { label: 'Add wishlist item', icon: <Plus size={16} /> },
  removeWishlistItem: { label: 'Remove wishlist item', icon: <Trash2 size={16} /> },
  remove: { label: 'Remove center', icon: <Settings size={16} /> },
}

export default function DonationCenterPortal() {
  const { token, setToken, ready } = useSession('DonationCenter')
  const [outTab, selectOutTab] = useHashTab(SIGNED_OUT_TABS, 'login')
  const [inTab, selectInTab] = useHashTab(SIGNED_IN_TABS, 'dashboard')
  const [notice, setNotice] = React.useState('')

  if (!ready) {
    return <main className="auth-page"><p className="loading">Loading…</p></main>
  }

  if (!token) {
    return (
      <main className={outTab === 'register' ? 'auth-page wide' : 'auth-page'}>
        <div className="dash-tabs center-tabs">
          <Tabs
            value={outTab}
            onChange={selectOutTab}
            options={[
              { value: 'login', label: 'Log in', icon: <LogIn size={16} /> },
              { value: 'register', label: 'Register a new center', icon: <UserPlus size={16} /> },
            ]}
          />
        </div>
        {outTab === 'login' ? (
          <LoginDonationCenter onLogin={() => setToken(getSession('DonationCenter'))} />
        ) : (
          <RegisterDonationCenter
            onRegistered={(message) => {
              setNotice(message)
              setToken(getSession('DonationCenter'))
            }}
          />
        )}
      </main>
    )
  }

  return (
    <main className="dashboard-main">
      <div className="dash-head">
        <div>
          <span className="eyebrow">Donation center</span>
          <h1>{SIGNED_IN_INFO[inTab].label}</h1>
          <p>Signed in as {usernameOf(token)}</p>
        </div>
        <Button variant="secondary" onClick={() => { signOut(); setToken(null); setNotice('') }}>
          <LogOut size={16} /> Sign out
        </Button>
      </div>
      {notice && <div className="dash-tabs"><Alert kind="success">{notice}</Alert></div>}
      <div className="dash-tabs">
        <Tabs value={inTab} onChange={selectInTab} options={SIGNED_IN_TABS.map((t) => ({ value: t, ...SIGNED_IN_INFO[t] }))} />
      </div>

      {inTab === 'dashboard' && <ShowDashboard />}
      {inTab === 'listInventory' && <ListInventory />}
      {inTab === 'addWishlistItem' && <AddWishlistItem />}
      {inTab === 'removeWishlistItem' && <RemoveWishlistItem />}
      {inTab === 'remove' && <RemoveDonationCenter onRemoved={() => {setToken(null); setNotice('')}}/>}
    </main>
  )
}
