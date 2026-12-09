import type { Metadata } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import TopBar from "@/components/TopBar";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Donazion",
  description: "Find a donation center, prepare a donation box, and manage donation centers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${dmSans.variable} ${manrope.variable} antialiased`}>
      <body>
        <div className="app">
          <TopBar />
          {children}
          <footer>
            <span className="brand">donazion</span>
            <p>CS3733 project</p>
          </footer>
        </div>
      </body>
    </html>
  );
}
