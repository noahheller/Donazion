import { requireRole } from '../auth'
import { createPool, type RowDataPacket } from 'mysql2/promise'

const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2,
});

const PAGE_SIZE = 6;

type CenterRow = RowDataPacket & {
  name: string
  lat: number
  lon: number
  address: string
  zipCode: string
  items: number | string
  inventoryValue: number
};


interface ResponsePayload {
  statusCode: number,
  message? : string,   // always exists
  error?: string
}


function mapCenter(row: CenterRow) {
  return {
    name: row.name,
    location: {
      lat: Number(row.lat),
      lon: Number(row.lon),
      address: row.address,
      zipCode: row.zipCode
      },
  };
}

type CountRow = RowDataPacket & {
  totalCenters: number | string
};

const centersColumn = 'dc.name, dc.lat, dc.lon, dc.address, dc.zip_code AS zipCode'

export const handler = async (event: unknown) => {
  const auth = requireRole(event, 'Organization')

  const { page = 1 } = event as { page?: number };
  if(typeof page !== 'number' || page < 1) {
    return {
      statusCode: 400,
      message: 'Invalid page number'
    }
  }
  try{
  const [counts] = await pool.execute<CountRow[]>(
    `SELECT COUNT(*) AS totalCenters FROM DonationCenters dc`
  );

  const [rows] = await pool.execute<CenterRow[]>(
    `SELECT ${centersColumn}, COUNT(i.dcName) AS items, COALESCE(SUM(i.price), 0) AS inventoryValue
    FROM (
      SELECT name, lat, lon, address, zip_code
      FROM DonationCenters
      ORDER BY name
      LIMIT ? OFFSET ?
    ) dc
    LEFT JOIN Items i ON i.dcName = dc.name
    GROUP BY dc.name, dc.lat, dc.lon, dc.address, dc.zip_code
    ORDER BY dc.name`, [PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );

  return {
    statusCode: 200,
    message: 'Success',
    donationCenters:rows.map((row) => ({
      name: row.name,
      location: {
        lat: Number(row.lat),
        lon: Number(row.lon),
        address: row.address,
        zipCode: row.zipCode
      },
      items: row.items,
      inventoryValue: Number(row.inventoryValue),
    })),
    page,
    totalPages: Math.ceil(Number(counts[0].totalCenters) / PAGE_SIZE)
  }
}
  catch (error) {
      const message = error instanceof Error ? error.message : String(error) //store error message
      console.error('organization/listDonationCenters:', message)
      return { statusCode: 400, error: 'Unable to load donation centers' }
  }
}
