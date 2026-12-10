import mysql from 'mysql2'
import { RowDataPacket } from 'mysql2/promise'

/**
 * List Categories helper
 * NOTE: url for this (like front end) is attached to root, not /other
 */

interface Category {
    name: string
}

interface ResponsePayload {
  statusCode: number,        // always exists
  categories? : Category[]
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
    interface CategoryRow extends RowDataPacket {
        name: string
    }

    // function to get all Category Items
    const listCategories = () => {
        return new Promise<CategoryRow[]>((resolve, reject) => {
            const selectQuery = "SELECT name FROM calc.Category ORDER BY name"

            pool.query<CategoryRow[]>(selectQuery, [], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message))
                } else {
                    resolve(rows)
                }
            })
        })
    }

    try {
        const catRows = await listCategories()
        response.categories = catRows.map((catRow) => ({
            name: catRow.name
        }))
        response.statusCode = 200                  // success!
    } catch (error) {
        response.error = error instanceof Error ? error.message : String(error)
    }

    return response
}