import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

// Helper to extract DB host for debugging (non-sensitive)
function getDbHost(conn?: string | undefined): string | null {
  if (!conn) return null;
  try {
    const u = new URL(conn);
    return u.hostname;
  } catch {
    const m = conn.match(/@([^/:]+)/);
    return m ? m[1] : null;
  }
}

const dbHost = getDbHost(process.env.DATABASE_URL);
console.info("DBG: DATABASE_URL defined?", !!process.env.DATABASE_URL);
console.info("DBG: DB host:", dbHost);

// Early exit if misconfigured (helps prevent localhost fallback)
if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL not set in environment. Check Vercel settings.");
  throw new Error("DATABASE_URL not set");
}
if (dbHost === "127.0.0.1" || dbHost === "localhost") {
  console.error("❌ DATABASE_URL points to localhost. Use your Supabase connection string.");
  throw new Error("DATABASE_URL misconfigured (localhost)");
}

// Initialize database pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
});

// SQL to ensure tables, indexes, and triggers exist
const setupSQL = `
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    max_mileage INTEGER NOT NULL CHECK (max_mileage > 0 AND max_mileage <= 500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_postal_code ON users(postal_code);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language plpgsql;

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE VIEW user_stats AS
SELECT 
    DATE_TRUNC('day', created_at) AS signup_date,
    COUNT(*) AS daily_signups,
    COUNT(*) OVER () AS total_users,
    COUNT(DISTINCT postal_code) OVER () AS unique_locations,
    AVG(max_mileage) OVER () AS avg_max_mileage,
    MAX(created_at) OVER () AS last_signup
FROM users
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY signup_date DESC;
`;

async function ensureSchema() {
  const client = await pool.connect();
  try {
    await client.query(setupSQL);
  } finally {
    client.release();
  }
}

let schemaReady: Promise<void> | null = null;

interface SignupRequest {
  email: string;
  postalCode: string;
  maxMileage: number;
}

function validateSignupData(data: any): data is SignupRequest {
  return (
    typeof data.email === "string" &&
    typeof data.postalCode === "string" &&
    typeof data.maxMileage === "number" &&
    data.email.length > 0 &&
    data.postalCode.length > 0 &&
    data.maxMileage > 0 &&
    data.maxMileage <= 500
  );
}

export async function POST(request: NextRequest) {
  if (!schemaReady) schemaReady = ensureSchema();
  await schemaReady;

  try {
    const body = await request.json();
    if (!validateSignupData(body)) {
      return NextResponse.json({ error: "Invalid input data" }, { status: 400 });
    }

    const { email, postalCode, maxMileage } = body;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    const client = await pool.connect();
    try {
      const existing = await client.query(
        "SELECT id FROM users WHERE email = $1",
        [email]
      );

      if (existing.rows.length > 0) {
        return NextResponse.json(
          { error: "Email already registered" },
          { status: 409 }
        );
      }

      const result = await client.query(
        "INSERT INTO users (email, postal_code, max_mileage) VALUES ($1, $2, $3) RETURNING id, created_at",
        [email, postalCode, maxMileage]
      );

      const newUser = result.rows[0];
      return NextResponse.json(
        {
          message: "Successfully signed up!",
          user: {
            id: newUser.id,
            email,
            postalCode,
            maxMileage,
            createdAt: newUser.created_at,
          },
        },
        { status: 201 }
      );
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Database error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  if (!schemaReady) schemaReady = ensureSchema();
  await schemaReady;

  try {
    const client = await pool.connect();
    try {
      const result = await client.query(
        "SELECT id, email, postal_code, max_mileage, created_at FROM users ORDER BY created_at DESC LIMIT 100"
      );

      return NextResponse.json(
        {
          users: result.rows.map((row) => ({
            id: row.id,
            email: row.email,
            postalCode: row.postal_code,
            maxMileage: row.max_mileage,
            createdAt: row.created_at,
          })),
        },
        { status: 200 }
      );
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Database error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
