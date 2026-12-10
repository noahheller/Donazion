import mysql from 'mysql2'
import { RowDataPacket } from 'mysql2/promise'
import { requireRole } from '../auth'

/**
 * List Wishlist Items helper
 * NOTE: url for this (like front end) is attached to root, not /other
 */

interface WishlistItem {
    name: string
    category: string
    lowPrice: number
    highPrice: number
}

interface ResponsePayload {
  statusCode: number,        // always exists
  wishlistItems? : WishlistItem[]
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
    interface WIRow extends RowDataPacket {
        name: string
        category: string
        lowPrice: number
        highPrice: number
    }

    // function to get all Wishlist Items for this Donation Center
    const listWishlistItems = (cognito_sub:string) => {
        return new Promise<WIRow[]>((resolve, reject) => {
            const selectQuery = `SELECT w.categoryItemName AS name, ci.category, ci.lowPrice, ci.highPrice
                                    FROM calc.WishlistItems w
                                    JOIN calc.DonationCenters dc ON dc.name = w.centerName
                                    JOIN calc.CategoryItems ci ON ci.name = w.categoryItemName 
                                    WHERE dc.cognito_sub = ?
                                    ORDER BY ci.category, w.categoryItemName`

            pool.query<WIRow[]>(selectQuery, [cognito_sub], (error, rows) => {
                if (error) {
                    reject(new Error("Database error: " + error.message))
                } else {
                    resolve(rows)
                }
            })
        })
    }

    try {
        const auth = requireRole(event, 'DonationCenter')
        const wiRows = await listWishlistItems(auth.sub)
        response.wishlistItems = wiRows.map((wiRow) => ({
            name: wiRow.name,
            category: wiRow.category,
            lowPrice: Number(wiRow.lowPrice),
            highPrice: Number(wiRow.highPrice)
        }))
        response.statusCode = 200                  // success!
    } catch (error) {
        response.error = error instanceof Error ? error.message : String(error)
    }

    return response
}