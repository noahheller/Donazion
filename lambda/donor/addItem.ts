import { createPool, type RowDataPacket } from 'mysql2/promise'
interface CategoryItem {
  name: string
  lowPrice: number
  highPrice: number
}
interface BoxItem {
  item: string
  price: number
  CategoryItem: CategoryItem
}
interface DonationCenter {
  name: string
  location: {
    lat: number
    lon: number
    address: string
    zipCode?: string
  }
}
interface RequestPayload {
    donationCenter: DonationCenter
    boxPrepared?: boolean
    items: BoxItem[]
    item: BoxItem
}
type CenterRow = RowDataPacket & {
    name: string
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
export const handler = async(event: RequestPayload) => {
    try {
      const {donationCenter, boxPrepared, items, item} = event
      if (!boxPrepared){
        return {
            statusCode: 400,
            error: 'Box has not been prepared',
        }
      }
      if (!donationCenter?.name){
        return{
            statusCode: 400,
            error: 'Invalid donation center',
        }
      }
      if (!item?.item || typeof item.price !== 'number'){
        return {
            statusCode: 400,
            error: 'Invalid Item provided',
        }
      }
      const [centerRows] = await pool.execute<CenterRow[]>(
        'SELECT name FROM DonationCenters WHERE name = ? LIMIT 1',
        [donationCenter.name],
      )
      if (centerRows.length !== 1){
        return {
            statusCode: 400,
            error: 'Invalid donation center',
        }
      }
      const duplicate = items?.some(
        (existingItem) =>
            existingItem.item.toLowerCase() === item.item.toLowerCase(),
      )
      if(duplicate){
        return {
            statusCode: 400,
            error: 'Item is already in box',
        }
      }
      const [categoryRows] = await pool.execute<CategoryItemRow[]>(
        `SELECT name, lowPrice, highPrice
        FROM CategoryItems
        WHERE name = ?
        LIMIT 1`,
        [item.CategoryItem.name],
      )
      if (categoryRows.length !== 1){
        return {
            statusCode: 400,
            error: 'Invalid item provided',
        }
      }
      const categoryItem = categoryRows[0]
      if (
      item.price < Number(categoryItem.lowPrice) ||
      item.price > Number(categoryItem.highPrice)
    ) {
      return {
        statusCode: 400,
        error: 'Item price is outside the acceptable range',
      }
    }
    const updatedItems = [...(items ?? []), item]
    return{
        statusCode: 200,
        items: updatedItems,
    }
    } catch (error: unknown) {
      const message = 
        error instanceof Error? error.message: String(error)
      console.error('donor/addItem:', message)
      return {
            statusCode: 400,
            error: 'Unable to add item to box'
        }
    }
}