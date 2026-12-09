import {createPool, type RowDataPacket } from "mysql2/promise";

const PAGE_SIZE = 6;
const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2,
});

type CenterRow = RowDataPacket & {
  name: string
  lat: number
  lon: number
  address: string
  zipCode: string
};


function mapCenter(row: CenterRow) {
  return {
    name: row.name,
    location: {
      lat: Number(row.lat),
      lon: Number(row.lon),
      address: row.address,
      zipCode: row.zipCode
    }
  };
}

type CountRow = RowDataPacket & {
  totalCenters: number | string
};

interface ResponsePayload {
  statusCode: number,
  message? : string,   // always exists
  error?: string
}


const centersColumn = 'dc.name, dc.lat, dc.lon, dc.address, dc.zip_code AS zipCode'

export const handler = async (event: { page?: string } | null ) => {
  const page = Number(event?.page) || 1;
  const OFFSET = (page - 1) * PAGE_SIZE;

  if (page < 1) {
    return {
      statusCode: 400,
      message: 'Invalid page number'
    };
  }

  try{
  const [counts] = await pool.execute<CountRow[]>(
    `SELECT COUNT(*) AS totalCenters FROM DonationCenters dc`
  );

  const [rows] = await pool.execute<CenterRow[]>(
    `SELECT ${centersColumn}
    FROM DonationCenters dc
    ORDER BY dc.name LIMIT ? OFFSET ?`, [PAGE_SIZE, OFFSET]
  );

  return {
    statusCode: 200,
    donationCenters: rows.map(mapCenter),
    page: page,
    totalPages: Math.ceil(Number(counts[0].totalCenters) / PAGE_SIZE)
  }
}
  catch (error) {
        const message = error instanceof Error ? error.message : String(error) //store error message
        console.error('donor/listDonationCenters:', message)

        return {
          statusCode: 400,
          message: 'Unable to load donation centers'
        }
    }
  }
