import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";

// Database configuration
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
});

// Interface for the request body
interface SignupRequest {
  email: string;
  postalCode: string;
  maxMileage: number;
}

// Validation function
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

const ALLOWED_ORIGINS = ["https://rhysbyers.ca", "https://www.rhysbyers.ca"];

function corsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
    return {};
  }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request: NextRequest) {
  const response = await handleSignup(request);
  for (const [name, value] of Object.entries(corsHeaders(request))) {
    response.headers.set(name, value);
  }
  return response;
}

async function handleSignup(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input data
    if (!validateSignupData(body)) {
      return NextResponse.json(
        { error: "Invalid input data" },
        { status: 400 }
      );
    }

    const { email, postalCode, maxMileage } = body;

    // Additional email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    const client = await pool.connect();

    try {
      // Check if email already exists
      const existingUser = await client.query(
        "SELECT id FROM users WHERE email = $1",
        [email]
      );

      if (existingUser.rows.length > 0) {
        return NextResponse.json(
          { error: "Email already registered" },
          { status: 409 }
        );
      }

      // Insert new user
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

    const errorMessage = error instanceof Error ? error.message : String(error);

    if (errorMessage.includes("duplicate key")) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    if (errorMessage.includes("connect") || errorMessage.includes("connection")) {
      return NextResponse.json(
        { error: "Database connection failed" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Optional: GET method to retrieve signups (for admin purposes)
export async function GET(request: NextRequest) {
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
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
