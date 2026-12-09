import { Row } from 'aws-cdk-lib/aws-cloudwatch';
import {  requireRole } from '../auth'
import { createPool, type RowDataPacket } from "mysql2/promise";

const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2,
});

const PAGE_SIZE = 6;

type DashboardRow =  RowDataPacket & {
  name: string
  inventoryCount: number | string
  inventoryValue: number | string
  wishlistCount: number | string
}

type WishlistRow = RowDataPacket & {
  name: string
  lowPrice: number | string
  highPrice: number | string
}
type DonationRow = RowDataPacket & {
  name: string;
  price: number | string;
  categoryItemName: string | null;
  lowPrice: number | null;
  highPrice: number | null;
}


interface ResponsePayload {
  statusCode: number,
  message? : string,   // always exists
  error?: string
}


export const handler = async (event: unknown) => {
  const auth = requireRole(event, 'DonationCenter')
  const { page = 1 } = event as { page?: number }

  if(page !== undefined && (typeof page !== 'number' || page < 1)) {
      return { statusCode: 400, message: 'Invalid page number' }
    }

  const { wishlistPage = 1, recentDonationsPage = 1 } = event as {
      wishlistPage?: unknown
      recentDonationsPage?: unknown
    }
  try {
    const [[summary]] = await pool.execute<DashboardRow[]>(`
      SELECT dc.name,
             COUNT(i.name) AS inventoryCount,
             COALESCE(SUM(i.price), 0) AS inventoryValue,
             (SELECT COUNT(*) FROM WishlistItems w WHERE w.centerName = dc.name) AS wishlistCount
      FROM DonationCenters dc
      LEFT JOIN Items i ON i.dcName = dc.name
      WHERE dc.cognito_sub = ?
      GROUP BY dc.name
      ORDER BY dc.name
      LIMIT 1`
    , [auth.sub])

      if (!summary) {
      return { statusCode: 400, error: 'Donation Center not found.' }
    }

    const [wishlist] = await pool.execute<WishlistRow[]>(`
      SELECT ci.name, ci.lowPrice, ci.highPrice
      FROM WishlistItems w
      JOIN CategoryItems ci ON ci.name = w.categoryItemName
      JOIN DonationCenters dc ON dc.name = w.centerName
      WHERE dc.name = ? AND dc.cognito_sub = ?
      ORDER BY ci.name
      LIMIT ? OFFSET ?
    `, [summary.name, auth.sub, PAGE_SIZE, (page - 1) * PAGE_SIZE])

    const [recentDonations] = await pool.execute<DonationRow[]>(`
      SELECT i.name, i.price, ci.name AS categoryItemName, ci.lowPrice, ci.highPrice
      FROM Items i
      JOIN CategoryItems ci ON ci.name = i.categoryItem
      JOIN DonationCenters dc ON dc.name = i.dcName
      WHERE dc.name = ? AND dc.cognito_sub = ?
      ORDER BY i.timeDonated DESC, i.name
      LIMIT ? OFFSET ?
    `, [summary.name, auth.sub, PAGE_SIZE, (page - 1) * PAGE_SIZE])

    const inventoryCount = Number(summary.inventoryCount)

    return {
      statusCode: 200,
      name: summary.name,
      inventoryCount,
      inventoryValue: Number(summary.inventoryValue),
      wishlist: wishlist.map(row => ({
        name: row.name,
        lowPrice: Number(row.lowPrice),
        highPrice: Number(row.highPrice)
      })),
      recentDonations: recentDonations.map(row => ({
        name: row.name,
        price: Number(row.price),
        categoryItem:
        { name: row.categoryItemName,
          lowPrice: Number(row.lowPrice),
          highPrice: Number(row.highPrice)
        }
      })),
      page,
      totalPages: Math.ceil(Math.max(Number(summary.wishlistCount), inventoryCount) / PAGE_SIZE)
    }
  }
     catch (error) {
        const message = error instanceof Error ? error.message : String(error) //store error message

        console.error('donationCenter/showDashboard:', message)
        return { statusCode: 400, error: 'Unable to load Donation Center Dashboard ' }
    }
}
