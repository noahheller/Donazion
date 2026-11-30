import { createPool, type RowDataPacket } from 'mysql2/promise'
interface Location {
  lat: number
  lon: number
  address: string
  zipCode?: string
}
interface DonationCenter {
  name: string
  location: Location
}
interface RequestPayload {
  donationCenter?: DonationCenter
  name?: string
  location?: Location
}
type CenterRow = RowDataPacket & {
  name: string
  lat: number
  lon: number
  address: string
  zip_code: string
}
interface Box {
  donationCenter: DonationCenter
  items: unknown[]
}
const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2,
})
export const handler = async (event: RequestPayload): Promise<{
  statusCode: number
  box?: Box
  error?: string
}> => {
  const selected = event?.donationCenter
  const name = selected?.name ?? event?.name
  if (!name || name.trim() === '') {
    return { statusCode: 400, error: 'Invalid Donation center' }
  }
  try {
    const [rows] = await pool.execute<CenterRow[]>(
      `SELECT name, lat, lon, address, zip_code
       FROM DonationCenters
       WHERE name = ?
       LIMIT 1`,
      [name],
    )
    if (rows.length !== 1) {
      return { statusCode: 400, error: 'Invalid Donation center' }
    }
    const center = rows[0]
    const donationCenter: DonationCenter = {
      name: center.name,
      location: {
        lat: Number(center.lat),
        lon: Number(center.lon),
        address: center.address,
        zipCode: center.zip_code,
      },
    }
    return {
      statusCode: 200,
      box: {
        donationCenter,
        items: [],
      },
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('donor/prepareBox:', message)
    return { statusCode: 400, error: 'Unable to prepare box' }
  }
}