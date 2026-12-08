import {  requireRole } from '../auth'
import { createPool, type RowDataPacket } from "mysql2/promise";

const pool = createPool({
  host: process.env.RDS_HOST,
  user: process.env.RDS_USER,
  password: process.env.RDS_PASSWORD,
  database: process.env.RDS_DATABASE,
  connectionLimit: 2,
});

const PAGE_SIZE = 6;

type CategoryItem = {
  name: string
  lowPrice: number
  highPrice: number
}

type CategoryList = {
  name: string
  items: CategoryItem[]
}

type DashboardRow = RowDataPacket & {
  totalCenters: number | string;
  categoryName: string | null;
  itemName: string | null;
  lowPrice: number | null;
  highPrice: number | null;
}

type TotalsRow = RowDataPacket & {
  totalCenters: number | string;
  totalCategories: number | string;
};

interface ResponsePayload {
  statusCode: number,
  message? : string,   // always exists
  error?: string
}


export const handler = async (event: unknown) => {
  const auth = requireRole(event, 'DonationCenter')
  const { page } = event as { page?: number }

  try{
    if(page !== undefined && (typeof page !== 'number' || page < 1)) {
      return { statusCode: 400, message: 'Invalid page number' }
    }

    const [totals] = await pool.execute<TotalsRow[]>(
      `SELECT (SELECT COUNT(*) FROM DonationCenters) AS totalCenters,
              (SELECT COUNT(*) FROM Category) AS totalCategories
      `)
      const categoryQuery = page == undefined ? 'SELECT name FROM Category' : 'SELECT name FROM Category ORDER BY name LIMIT ? OFFSET ?'

      const values = page === undefined ? [] : [PAGE_SIZE, (page - 1) * PAGE_SIZE]

      const [rows] = await pool.execute<DashboardRow[]>(
      `SELECT c.name AS categoryName, ci.name AS itemName, ci.lowPrice, ci.highPrice
       FROM (${categoryQuery}) c
      LEFT JOIN CategoryItems ci ON ci.category = c.name
      ORDER BY c.name, ci.name`, values
    )

    const categories = new Map<string, CategoryList>();
    for (const row of rows) {
      if(row.categoryName === null) continue;

      let category = categories.get(row.categoryName);
      if (!category) {
        category = { name: row.categoryName, items: [] };
        categories.set(row.categoryName, category);
      }
      if (row.itemName !== null && row.itemName !== "") {
        category.items.push({
          name: row.itemName,
          lowPrice: Number(row.lowPrice) || 0,
          highPrice: Number(row.highPrice) || 0
        });
      }
    }
    return {
      statusCode: 200,
      username: auth.username,
      totalCenters: Number(totals[0]?.totalCenters),
      categories: [...categories.values()],
      ...(page === undefined ? {} : { page, totalPages: Math.ceil(Number(totals[0]?.totalCategories) / PAGE_SIZE) })
    }
  }
     catch (error) {
        const message = error instanceof Error ? error.message : String(error) //store error message

        console.error('donationCenter/showDashboard:', message)
        return { statusCode: 400, error: 'Unable to load Donation Center Dashboard ' }
    }
}
