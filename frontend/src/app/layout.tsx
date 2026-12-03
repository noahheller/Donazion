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
          <Link href="/donationCenter/register">Register Donation Center</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/login">Login Donation Center</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/remove">Remove Donation Center</Link>&nbsp;|&nbsp;
          <Link href="/donationCenter/addWishlistItem">Add Wishlist Item</Link>&nbsp;|&nbsp;
          <Link href="/organization/login">Login Organization</Link>&nbsp;|&nbsp;
          <Link href="/organization/showDashboard">Organization Dashboard</Link>&nbsp;|&nbsp;
          <Link href="/organization/uploadCategoryItems">Upload Category Items</Link>&nbsp;|&nbsp;
          <Link href="/organization/addCategory">Add Category</Link>&nbsp;|&nbsp;
          <Link href="/organization/removeCategory">Remove Category</Link>&nbsp;|&nbsp;
          <Link href="/organization/removeCategoryItem">Remove Category Item</Link>&nbsp;|&nbsp;
          <Link href="/donor/listDonationCenters">List Donation Centers</Link>&nbsp;|&nbsp;
<<<<<<< HEAD
          <Link href="/donor/prepareBox">Prepare Box</Link>&nbsp;|&nbsp;
          <Link href="/donor/addItem">Add Item to Box</Link>&nbsp;|&nbsp;
          <Link href="/donor/removeItem">Remove Item from Box</Link>&nbsp;|&nbsp;
=======
          <Link href="/donor/listDonationCentersByWish">Search Donation Centers By Wish</Link>
>>>>>>> 35e4217cc308a5b72e58c948ebe1c8c0246aaa3a
        </nav>
        {children}
      </body>
    </html>
  );
}
