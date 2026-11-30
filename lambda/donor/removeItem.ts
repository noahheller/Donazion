import { createPool, type RowDataPacket } from 'mysql2/promise'
interface CategoryItem {
  name: string
  lowPrice: number
  highPrice: number
}
interface BoxItem {
  item: string
  price: number
  CategoryItem: {
    name: string
    lowPrice: number
    highPrice: number
  }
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
    items: BoxItem[]
    item: BoxItem | string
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
        if (!Array.isArray(event.items) || event.items.length === 0){
            return{
                statusCode: 400,
                error: 'Box is empty'
            }
        }
        if (!event.item){
            return{
                statusCode: 400,
                error: 'Invalid item provided',
            }
        }
        const itemName = 
          typeof event.item === 'string'
            ? event.item
            : event.item.item
        if (!itemName){
            return{
                statusCode: 400,
                error: 'Invalid item provided',
            }
        }
        const itemExists = event.items.some(
            (item) => item.item.toLowerCase() === itemName.toLowerCase(),
        )
        if (!itemExists){
            return{
                statusCode: 400,
                error: 'Item not in box',
            }
        }
        const updatedItems = event.items.filter(
            (item) => item.item.toLowerCase() !== itemName.toLowerCase(),
        )
        return{
            statusCode: 200,
            items: updatedItems,
        }
    } catch (error: unknown){
        const message = error instanceof Error ? error.message: String(error)
      console.error('donor/removeItem:', message)
      return{
        statusCode: 400,
        error: 'Cannot remove item from box'
      }
    }
}