-- PostgreSQL Database Setup Script
-- Run this script to create the users table

-- Create the database (run this as postgres user)
-- CREATE DATABASE signup_app;

-- Connect to your database and run the following:

-- Create the users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    max_mileage INTEGER NOT NULL CHECK (max_mileage > 0 AND max_mileage <= 500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_postal_code ON users(postal_code);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Optional: Create a view for analytics
CREATE OR REPLACE VIEW user_stats AS
SELECT 
    COUNT(*) as total_users,
    COUNT(DISTINCT postal_code) as unique_locations,
    AVG(max_mileage) as avg_max_mileage,
    MAX(created_at) as last_signup,
    DATE_TRUNC('day', created_at) as signup_date,
    COUNT(*) as daily_signups
FROM users 
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY signup_date DESC;

-- Sample queries for testing:
-- SELECT * FROM users;
-- SELECT * FROM user_stats;
-- SELECT postal_code, COUNT(*) as count FROM users GROUP BY postal_code ORDER BY count DESC;

