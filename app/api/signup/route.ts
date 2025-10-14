import { NextResponse } from "next/server";
import { Pool } from "pg";

export async function GET() {
  try {
    console.log("Testing database connection...");
    console.log("DATABASE_URL exists:", !!process.env.DATABASE_URL);
    console.log("DATABASE_URL preview:", process.env.DATABASE_URL ? process.env.DATABASE_URL.substring(0, 50) + "..." : "NOT SET");

    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
    });

    // Test basic connection
    const timeResult = await pool.query("SELECT NOW() as current_time");
    console.log("Connection successful, current time:", timeResult.rows[0].current_time);

    // Test if users table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'users'
      );
    `);

    const tableExists = tableCheck.rows[0].exists;
    console.log("Users table exists:", tableExists);

    let userData = [];
    if (tableExists) {
      // Get users data
      const usersResult = await pool.query("SELECT * FROM users ORDER BY created_at DESC LIMIT 10");
      userData = usersResult.rows;
      console.log("Found", userData.length, "users");
    }

    await pool.end();

    return NextResponse.json({ 
      success: true,
      message: "Database connection successful!",
      currentTime: timeResult.rows[0].current_time,
      tableExists,
      usersCount: userData.length,
      users: userData,
      environment: process.env.NODE_ENV,
      databaseUrlSet: !!process.env.DATABASE_URL
    });

  } catch (error) {
    console.error("Database connection failed:", error);

    return NextResponse.json({ 
      success: false,
      error: error.message,
      errorCode: error.code,
      environment: process.env.NODE_ENV,
      databaseUrlSet: !!process.env.DATABASE_URL
    }, { status: 500 });
  }
}
