
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Validate required environment variables
if (!process.env.DATABASE_URL) {
  console.error('✗ ERROR: DATABASE_URL environment variable is not set');
  console.error('Please create a .env file with DATABASE_URL or set individual DB_* variables');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Optional pool configuration
  max: 20, // maximum number of clients in the pool
  idleTimeoutMillis: 30000, // close idle clients after 30 seconds
  connectionTimeoutMillis: 2000, // return an error after 2 seconds if connection cannot be established
});

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
});

export default pool;
