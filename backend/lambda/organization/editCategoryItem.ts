import { requireRole } from '../auth'
import { createPool, RowDataPacket } from 'mysql2/promise'

const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE
})

type CategoryItem = {
  name: string
  lowPrice: number
  highPrice: number
}

type Category = {
  name: string
  items: CategoryItem[]
}

type CategoryRow = RowDataPacket & {
  CategoryName: string
  name: string
  lowPrice: number
  highPrice: number
}

interface ResponsePayload {
  statusCode: number,
  categories?: Category[]
  message? : string,   // always exists
  error?: string
}

export const updateCategoryItem = async (category : string,  originalName: string, item: CategoryItem) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [matchingItems] = await connection.execute<RowDataPacket[]>(
      'SELECT name FROM CategoryItems WHERE category = ? AND name = ? FOR UPDATE',
      [category, originalName]
    )

    if (matchingItems.length === 0) {
      await connection.rollback()
      return null
    }

    await connection.execute(
      'UPDATE CategoryItems SET name = ?, lowPrice = ?, highPrice = ? WHERE category = ? AND name = ?',
      [item.name, item.lowPrice, item.highPrice, category, originalName]
    )

    const [rows] = await connection.execute<CategoryRow[]>(
      `SELECT c.name AS categoryName, ci.name AS itemName, ci.lowPrice, ci.highPrice FROM Category c
      LEFT JOIN CategoryItems ci ON ci.category = c.name
      ORDER BY c.name, ci.name`)

    const categories = new Map<string, Category>()
    for (const row of rows) {
      let entry = categories.get(row.categoryName)
      if(!entry) {
        entry = { name: row.categoryName, items: [] }
        categories.set(row.categoryName, entry)
      }
      if(row.itemName !== null) {
        entry.items.push({
          name: row.itemName,
          lowPrice: row.lowPrice,
          highPrice: row.highPrice
        })
      }
    }

    await connection.commit()
    return [...categories.values()]
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release();
  }
}

export const handler = async (event: unknown) : Promise<ResponsePayload> => {
  const response: ResponsePayload = { statusCode: 400 }

  const { category, originalName, item } = event as {
      category?: string
      originalName?: string
      item?: CategoryItem
    }

  // Caller verified by the Cognito authorizer. Use auth.username / auth.sub instead of
  // the "username" + "securityCredentials" fields in APIDesign.md.
  try{
   const auth = requireRole(event, 'Organization')
  } catch (error) {
    throw new Error('Require valid credentials')
  }

  if (!category?.trim() || !originalName?.trim() || !item?.name?.trim()) {
      throw new Error('Category, original name, and item name are required.')
  }

  const {name, lowPrice, highPrice} = item
  if (typeof lowPrice !== 'number' || typeof highPrice !== 'number' || lowPrice < 0 || highPrice < 0 || highPrice < lowPrice) {
    throw new Error('Enter a valid price range with 0 ≤ low price ≤ high price')
  }

  let categories
  try{
    categories = await updateCategoryItem(category, originalName, item)

    if (categories === null) {
      throw new Error('Category item not found.')
    }
    response.statusCode = 200
    response.categories = categories
  } catch (error) {
    response.error = error instanceof Error ? error.message : String(error)
  }

  return response
}
