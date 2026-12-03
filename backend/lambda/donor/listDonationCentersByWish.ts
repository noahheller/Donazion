import { createPool, type RowDataPacket } from 'mysql2/promise'

// define OUTSIDE so it is reused between invocations
const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2, // keep small per lambda container
})

type CenterRow = RowDataPacket & {
  name: string
  lat: number
  lon: number
  address: string
  zipCode: string
}

export const handler = async (event: any) => {
  const wish = String(event?.wish ?? '').trim()
  if (!wish) {
    throw new Error('Wishlist item is required')
  }

  try {
    // One JOIN instead of two queries: no empty "IN ()" when nothing matches.
    // WishlistItems.centerName is the donation center's name, categoryItemName is the item.
    const [rows] = await pool.execute<CenterRow[]>(
      `SELECT DISTINCT dc.name, dc.lat, dc.lon, dc.address, dc.zip_code AS zipCode
       FROM DonationCenters dc
       JOIN WishlistItems w ON w.centerName = dc.name
       WHERE w.categoryItemName = ?
       ORDER BY dc.name`,
      [wish]
    )

    return {
      donationCenters: rows.map(row => ({
        name: row.name,
        location: {
          lat: Number(row.lat),
          lon: Number(row.lon),
          address: row.address,
          zipCode: row.zipCode,
        },
      })),
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('donor/listDonationCentersByWish:', message)

    throw new Error('Unable to load donation centers')
  }
}
