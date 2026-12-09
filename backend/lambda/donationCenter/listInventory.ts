import { requireRole } from '../auth'
import { createPool, type RowDataPacket } from 'mysql2/promise'

const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2,
})

const PAGE_SIZE = 6;

type InventoryRow = RowDataPacket & {
  name: string;
  category: string;
  value: number | string
}

type CountRow = RowDataPacket & {
  totalItems: number | string;
}

export const handler = async (event: unknown) => {
  // Caller verified by the Cognito authorizer. Use auth.username / auth.sub instead of
  // the "username" + "securityCredentials" fields in APIDesign.md.
  const auth = requireRole(event, 'DonationCenter')

  try {
    const { page = 1 } = event as { page: number }

    if (page < 1 || !Number.isInteger(page) || typeof page !== 'number') {
      return { statusCode: 400, message: 'Invalid page number' }
    }


  const [counts] = await pool.execute<CountRow[]>(
    `SELECT COUNT(*) AS totalItems
    FROM Items i
    JOIN DonationCenters dc ON dc.name = i.dcName
    WHERE dc.cognito_sub = ?`, [auth.sub])

  const [rows] = await pool.execute<InventoryRow[]>(
    `SELECT i.name, ci.category, i.price AS value
    FROM Items i
    JOIN DonationCenters dc ON dc.name = i.dcName
    JOIN CategoryItems ci ON ci.name = i.categoryItem
    WHERE dc.cognito_sub = ?
    ORDER BY i.name
    LIMIT ? OFFSET ?`, [auth.sub, PAGE_SIZE, (page - 1) * PAGE_SIZE])

  return {
    statusCode: 200,
    inventory: rows.map(({ name, category, value }) =>
      ({ name, category, value: Number(value), })),
    page,
    totalPages: Math.ceil(Number(counts[0].totalItems) / PAGE_SIZE)
  }
}
  catch (error) {
        const message = error instanceof Error ? error.message : String(error) //store error message

        console.error('donationCenter/listInventory:', message)
        return { statusCode: 400, error: 'Unable to load Donation Center List Inventory ' }
    }
}

