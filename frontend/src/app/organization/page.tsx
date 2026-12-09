'use client'
import React from 'react'
import { Building2, ChartBar, FolderMinus, FolderPlus, LockKeyhole, LogOut, Pencil, Trash2, Upload } from 'lucide-react'
import { getSession, signOut, usernameOf } from '@/lib/auth'
import { useSession } from '@/lib/useSession'
import { useHashTab } from '@/lib/useHashTab'
import { Button, Tabs } from '@/components/ui'
import LoginOrganization from './_components/LoginOrganization'
import ShowDashboard from './_components/ShowDashboard'
import ListDonationCenters from './_components/ListDonationCenters'
import AddCategory from './_components/AddCategory'
import RemoveCategory from './_components/RemoveCategory'
import UploadCategoryItems from './_components/UploadCategoryItems'
import EditCategoryItem from './_components/EditCategoryItem'
import RemoveCategoryItem from './_components/RemoveCategoryItem'
import ChangePassword from './_components/ChangePassword'

const TABS = ['dashboard', 'listDonationCenters', 'addCategory', 'removeCategory', 'uploadCategoryItems', 'editCategoryItem', 'removeCategoryItem', 'changePassword'] as const
type Tab = (typeof TABS)[number]

const TAB_INFO: Record<Tab, { label: string; icon: React.ReactNode }> = {
  dashboard: { label: 'Dashboard', icon: <ChartBar size={16} /> },
  listDonationCenters: { label: 'Donation centers', icon: <Building2 size={16} /> },
  addCategory: { label: 'Add category', icon: <FolderPlus size={16} /> },
  removeCategory: { label: 'Remove category', icon: <FolderMinus size={16} /> },
  uploadCategoryItems: { label: 'Upload items', icon: <Upload size={16} /> },
  editCategoryItem: { label: 'Edit item', icon: <Pencil size={16} /> },
  removeCategoryItem: { label: 'Remove item', icon: <Trash2 size={16} /> },
  changePassword: { label: 'Password', icon: <LockKeyhole size={16} /> },
}

export default function OrganizationPortal() {
  const { token, setToken, ready } = useSession('Organization')
  const [tab, selectTab] = useHashTab(TABS, 'dashboard')

  if (!ready) {
    return <main className="auth-page"><p className="loading">Loading…</p></main>
  }

  if (!token) {
    return (
      <main className="auth-page">
        <LoginOrganization onLogin={() => setToken(getSession('Organization'))} />
      </main>
    )
  }

  return (
    <main className="dashboard-main">
      <div className="dash-head">
        <div>
          <span className="eyebrow">Organization</span>
          <h1>{TAB_INFO[tab].label}</h1>
          <p>Signed in as {usernameOf(token)}</p>
        </div>
        <Button variant="secondary" onClick={() => { signOut(); setToken(null) }}>
          <LogOut size={16} /> Sign out
        </Button>
      </div>
      <div className="dash-tabs">
        <Tabs value={tab} onChange={selectTab} options={TABS.map((t) => ({ value: t, ...TAB_INFO[t] }))} />
      </div>

      {tab === 'dashboard' && <ShowDashboard />}
      {tab === 'listDonationCenters' && <ListDonationCenters />}
      {tab === 'addCategory' && <AddCategory />}
      {tab === 'removeCategory' && <RemoveCategory />}
      {tab === 'uploadCategoryItems' && <UploadCategoryItems />}
      {tab === 'editCategoryItem' && <EditCategoryItem />}
      {tab === 'removeCategoryItem' && <RemoveCategoryItem />}
      {tab === 'changePassword' && <ChangePassword />}
    </main>
  )
}
