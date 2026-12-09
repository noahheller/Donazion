import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from 'next/link'
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Donazion",
  description: "For CS3733",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <nav>
          <Link href="/">Home</Link>&nbsp;|&nbsp;
          <br/>
          <Link href="/donationCenter/register">Register Donation Center</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/login">Login Donation Center</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/remove">Remove Donation Center</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/listInventory">List Inventory</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/showDashboard">Show Dashboard</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/addWishlistItem">Add Wishlist Item</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/removeWishlistItem">Remove Wishlist Item</Link>&nbsp;|&nbsp;
          <br/>
          <Link href="/organization/login">Login Organization</Link>&nbsp;|&nbsp;
          <Link href="/organization/showDashboard">Organization Dashboard</Link>&nbsp;|&nbsp;
          <Link href="/organization/listDonationCenters">List Donation Centers</Link>&nbsp;|&nbsp;
          <Link href="/organization/uploadCategoryItems">Upload Category Items</Link>&nbsp;|&nbsp;
          <Link href="/organization/addCategory">Add Category</Link>&nbsp;|&nbsp;
          <Link href="/organization/removeCategory">Remove Category</Link>&nbsp;|&nbsp;
          <Link href="/organization/editCategoryItem">Edit Category Item</Link>&nbsp;|&nbsp;
          <Link href="/organization/removeCategoryItem">Remove Category Item</Link>&nbsp;|&nbsp;
          <Link href="/organization/changePassword">Change Password</Link>&nbsp;|&nbsp;
          <br/>
          <Link href="/donor/listDonationCenters">List Donation Centers</Link>&nbsp;|&nbsp;
          <Link href="/donor/listDonationCentersByWish">Search Donation Centers By WishList</Link>&nbsp;|&nbsp;
          <Link href="/donor/mapDonationCenters">Search Donation Centers On Map</Link>&nbsp;|&nbsp;
          <Link href="/donor/prepareBox">Prepare Box</Link>&nbsp;|&nbsp;
          <Link href="/donor/addItem">Add Item to Box</Link>&nbsp;|&nbsp;
          <Link href="/donor/removeItem">Remove Item from Box</Link>&nbsp;|&nbsp;
          <Link href="/donor/completeBoxDonation">Complete Box Donation</Link>&nbsp;|&nbsp;
        </nav>
        {children}
      </body>
    </html>
  );
}
