import {createPool, type RowDataPacket } from "mysql2/promise";
import zipcodes from "zipcodes";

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

// AI did this math. Hopefully it works.
// Rough distance in miles: treat the map as flat.
// One degree of latitude is about 69 miles; a degree of longitude shrinks by cos(latitude).
function distanceMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dy = (lat2 - lat1) * 69
  const dx = (lon2 - lon1) * 69 * Math.cos(lat1 * Math.PI / 180)
  return Math.sqrt(dx * dx + dy * dy)
}

export const handler = async (event: any) => {
  const zipCode = String(event.zipCode).padStart(5, '0')
  const radius = Number(event.radius)

  if (!(radius > 0)) {
    throw new Error('Radius must be a positive number')
  }

  const zip = zipcodes.lookup(zipCode)
  if (!zip) {
    throw new Error('Zip code does not exist')
  }

  try {
    const [rows] = await pool.query<CenterRow[]>(
      'SELECT name, lat, lon, address, zip_code AS zipCode FROM DonationCenters'
    );

    const donationCenters = rows
      .map(row => ({
        name: row.name,
        location: {
          lat: Number(row.lat),
          lon: Number(row.lon),
          address: row.address,
          zipCode: row.zipCode
        },
        distance: Math.round(distanceMiles(zip.latitude, zip.longitude, Number(row.lat), Number(row.lon)) * 10) / 10,
      }))
      .filter(center => center.distance <= radius)
      .sort((a, b) => a.distance - b.distance)

    return { donationCenters }
  }
  catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error) //store error message
    console.error('donor/mapDonationCenters:', message)

    throw new Error('Unable to load donation centers')
  }
}
