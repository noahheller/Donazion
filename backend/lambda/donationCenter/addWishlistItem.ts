import mysql from 'mysql2'
import { RowDataPacket } from 'mysql2/promise'
import { requireRole } from '../auth'

/**
 * Add Wishlist Item use case
 */

// errors: invalid credentials, not valid category item, item already in wishlist

interface RequestPayload {
    catItemName: string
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

  // function that will add wishlist item
  const addWishlistItem = (catItemName:string, dcName:string) => {
      return new Promise((resolve, reject) => {
            const insertQuery = "INSERT INTO calc.WishlistItems (categoryItemName, centerName) VALUES (?, ?)"

            pool.query(insertQuery, [catItemName, dcName], (error, insertResult) => {
                if (error) {
                    if (error.errno === 1062) {          // duplicate entry
                        reject(new Error(`"${catItemName}" is already in your wishlist`))
                    } else if (error.errno === 1452) {   // foreign key fails: not a valid category item
                        reject(new Error(`"${catItemName}" is not a valid category item`))
                    } else {
                        reject(new Error("Database error: " + error.message))
                    }
                } else {
                    resolve(insertResult)
                }
            })
      })
  }

    try {
        // Caller verified by the Cognito authorizer. Use auth.username / auth.sub
        const auth = requireRole(event, 'DonationCenter')
        const catItemName = event.catItemName
        if (catItemName !== undefined) {
            if (catItemName === "") {
                throw new Error ("empty category item name in name field")
            }

            const cognito_sub = auth.sub

            const dcName  = await findDCName(cognito_sub)    // validate DC exists
            if (dcName === undefined) {
              response.error = "Donation Center cannot be found"
              return response
            }

            const added = await addWishlistItem(catItemName, dcName)

            response.statusCode = 200                  // success!
            response.message = "successfully added wishlist item" // change to give back all wishlist items
        } else {
            throw new Error ("missing Category Item name field") 
        }
    } catch (error) {
        response.error = error instanceof Error ? error.message : String(error) // store error's message whether it is Error object or string/object
    }

    return response
}
