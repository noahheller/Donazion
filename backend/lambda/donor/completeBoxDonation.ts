import { createPool, type RowDataPacket } from 'mysql2/promise'

interface CategoryItem {
  name: string
  lowPrice?: number
  highPrice?: number
}
interface BoxItem {
  item: string
  price: number
  CategoryItem: CategoryItem
}
interface DonationCenter {
  name: string
  location?: {
    lat: number
    lon: number
    address: string
    zipCode?: string
  }
}
interface RequestPayload {
  donationCenter?: DonationCenter
  boxPrepared?: boolean
  items?: BoxItem[]
}
interface Receipt {
  dateTimeOfDonation: string
  donationCenter: DonationCenter
  items: BoxItem[]
  totalValue: number
}
type CenterRow = RowDataPacket & {
  name: string
  lat: number
  lon: number
  address: string
  zip_code: string
}
type CategoryItemRow = RowDataPacket & {
  name: string
  lowPrice: number
  highPrice: number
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
  receipt?: Receipt
  error?: string
}> => {
  const { donationCenter, boxPrepared, items } = event ?? {}

  if (!boxPrepared) {
    return { statusCode: 400, error: 'Box has not been prepared' }
  }
  if (!donationCenter?.name || donationCenter.name.trim() === '') {
    return { statusCode: 400, error: 'Invalid Donation center' }
  }
  if (!Array.isArray(items) || items.length === 0) {
    return { statusCode: 400, error: 'Box is empty' }
  }
  const connection = await pool.getConnection()
  try {
    const [centerRows] = await connection.execute<CenterRow[]>(
      `SELECT name, lat, lon, address, zip_code
       FROM DonationCenters
       WHERE name = ?
       LIMIT 1`,
      [donationCenter.name],
    )
    if (centerRows.length !== 1) {
      return { statusCode: 400, error: 'Invalid Donation center' }
    }
    const center = centerRows[0]

    // Re-validate every item against the current category price ranges, since the
    // box lives in the donor's browser and could have been edited.
    const validatedItems: BoxItem[] = []
    for (const boxItem of items) {
      const [categoryRows] = await connection.execute<CategoryItemRow[]>(
        `SELECT name, lowPrice, highPrice
         FROM CategoryItems
         WHERE name = ?
         LIMIT 1`,
        [boxItem.CategoryItem.name],
      )
      if (categoryRows.length !== 1) {
        return { statusCode: 400, error: 'Invalid item provided' }
      }
      const category = categoryRows[0]
      const lowPrice = Number(category.lowPrice)
      const highPrice = Number(category.highPrice)
      if (boxItem.price < lowPrice || boxItem.price > highPrice) {
        return { statusCode: 400, error: 'Invalid item provided' }
      }
      validatedItems.push({
        item: boxItem.item,
        price: boxItem.price,
        CategoryItem: { name: category.name, lowPrice, highPrice },
      })
    }

    // Add all items to the center's inventory atomically
    await connection.beginTransaction()
    const dateTime = new Date().toISOString();
    try {
      for (const boxItem of validatedItems) {
        await connection.execute(
          `INSERT INTO Items (name, dcName, price, categoryItem, timeDonated)
           VALUES (?, ?, ?, ?, ?)`,
          [boxItem.item, center.name, boxItem.price, boxItem.CategoryItem.name, dateTime]
        )
      }
      await connection.commit()
    } catch (insertError) {
      await connection.rollback()
      throw insertError
    }

    return {
      statusCode: 200,
      receipt: {
        dateTimeOfDonation: dateTime,
        donationCenter: {
          name: center.name,
          location: {
            lat: Number(center.lat),
            lon: Number(center.lon),
            address: center.address,
            zipCode: center.zip_code,
          },
        },
        items: validatedItems,
        totalValue: validatedItems.reduce((sum, boxItem) => sum + boxItem.price, 0),
      },
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('donor/completeBoxDonation:', message)
    return { statusCode: 400, error: 'Unable to complete box donation' }
  } finally {
    connection.release()
  }
}
