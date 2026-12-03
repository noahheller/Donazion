import mysql from 'mysql2'
import { RowDataPacket } from 'mysql2/promise'
import { requireRole } from '../auth'

/**
 * Remove Wishlist Item use case
 */

// errors: invalid credentials, wishlist item dne

interface RequestPayload {
    wlItemName: string
}

interface ResponsePayload {
  statusCode: number,        // always exists
  message? : string, 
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

export const handler = async (event: RequestPayload) => {
  // assume this will fail until proven that it will succeed.
  let response:ResponsePayload = { statusCode: 400 }

  // Get all Donation Center names
  interface DCRow extends RowDataPacket {
      name: string
  }

  // Get all Wishlist Item rows
  interface WLItemRow extends RowDataPacket {
      itemName: string,
      centerName: string
  }

  // function to find Donation Center name from cognito sub
  const findDCName = (cognito_sub: string) => {
    return new Promise<string | undefined>((resolve, reject) => {
        const selectQuery = "SELECT name from calc.DonationCenters where cognito_sub=?"

        pool.query<DCRow[]>(selectQuery, [cognito_sub], (error, rows) => {
            if (error) {
                reject(new Error("Database error: " + error.message))
            } else {
                let name = undefined
                if (rows && rows.length > 0) { 
                name = rows[0].name 
                }
                resolve(name)
            }
        })
    })
  }

  // function to validate that wishlist item exists
  const checkWLItemExists = (itemName:string, dcName:string) => {
    return new Promise((resolve, reject) => {
      const selectQuery = "SELECT * from calc.WishlistItems where categoryItemName=? AND centerName = ?"

      pool.query<WLItemRow[]>(selectQuery, [itemName, dcName], (error, rows) => {
            if (error) {
                reject(new Error("Database error: " + error.message))
            } else {
                resolve(rows.length > 0)
            }
      })
    })
  }

  // function that will remove wishlist item
  const removeWishlistItem = (wlItemName:string, dcName:string) => {
      return new Promise((resolve, reject) => {
            const removeQuery = "DELETE FROM calc.WishlistItems WHERE categoryItemName = ? AND centerName = ?"

            pool.query(removeQuery, [wlItemName, dcName], (error, removeResult) => {
                if (error) {
                  reject(new Error("Database error: " + error.message))
                } else {
                    resolve(removeResult)
                }
            })
      })
  }

  try {
    // Caller verified by the Cognito authorizer. Use auth.username / auth.sub
    const auth = requireRole(event, 'DonationCenter')
    const cognito_sub = auth.sub
    const wlItem = event.wlItemName
    const dcName = await findDCName(cognito_sub)
    if (dcName === undefined) {
      throw new Error("Donation center not found")
    }
    if (wlItem !== undefined) {
        if (wlItem === "") {
            throw new Error ("empty wishlist item name in name field")
        }

        const exists  = await checkWLItemExists(wlItem, dcName)    // validate wishlist item exists for this DC
        if (!exists) {
            throw new Error (`"${wlItem}" is not on your wishlist`)
        }

        const removed = await removeWishlistItem(wlItem, dcName)

        response.statusCode = 200                  // success!
        response.message = "successfully removed wishlist item"
    } else {
        throw new Error ("missing Wishlist Item Name field") 
    }
  } catch (error) {
      response.error = error instanceof Error ? error.message : String(error) // store error's message whether it is Error object or string/object
  }

  return response
}
