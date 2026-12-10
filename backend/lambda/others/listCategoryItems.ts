import mysql from 'mysql2'
import { RowDataPacket } from 'mysql2/promise'

/**
 * List Category Items helper
 * NOTE: url for this (like front end) is attached to root, not /other
 */

interface CategoryItem {
    name: string
    category: string
    lowPrice: number
    highPrice: number
}

interface ResponsePayload {
  statusCode: number,        // always exists
  categoryItems? : CategoryItem[]
  error?: string
}

// specify credentials. Created OUTSIDE handler, so it can be reused 
const pool = mysql.createPool({
    host: 	process.env.RDS_HOST!,
    user: 	process.env.RDS_USER!,
    password: process.env.RDS_PASSWORD!,
    database: process.env.RDS_DATABASE!,
    connectionLimit: 2, // keep small per lambda container
})

export const handler = async (event: any) => {
    // assume this will fail until proven that it will succeed.
    let response:ResponsePayload = { statusCode: 400 }

    // Get all Category Items
    interface CIRow extends RowDataPacket {
        name: string
        category: string
        lowPrice: number
        highPrice: number
    }

    // function to get all Category Items
    const listCatItems = () => {
        return new Promise<CIRow[]>((resolve, reject) => {
            const selectQuery = "SELECT name, category, lowPrice, highPrice FROM CategoryItems ORDER BY category, name"

            pool.query<CIRow[]>(selectQuery, [], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message))
                } else {
                    resolve(rows)
                }
            })
        })
    }

    try {
        const ciRows = await listCatItems()
        response.categoryItems = ciRows.map((ciRow) => ({
            name: ciRow.name,
            category: ciRow.category,
            lowPrice: Number(ciRow.lowPrice),
            highPrice: Number(ciRow.highPrice)
        }))
        response.statusCode = 200                  // success!
    } catch (error) {
        response.error = error instanceof Error ? error.message : String(error)
    }

    return response
}