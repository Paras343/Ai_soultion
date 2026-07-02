require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const pool = new Pool({
  host: process.env.PGHOST,
  port: parseInt(process.env.PGPORT),
  user: process.env.PGUSER,
  password: String(process.env.PGPASSWORD),
  database: process.env.PGDATABASE,
  ssl: false,
});

async function setup() {
  const client = await pool.connect();
  try {
    console.log('Creating enquiries table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS enquiries (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        company VARCHAR(255),
        country VARCHAR(100),
        job_title VARCHAR(255),
        job_details TEXT,
        status VARCHAR(50) DEFAULT 'new',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✓ Enquiries table ready');

    console.log('Creating admins table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✓ Admins table ready');

    const existing = await client.query(
      `SELECT id FROM admins WHERE username = 'admin'`
    );
    if (existing.rows.length === 0) {
      const hash = await bcrypt.hash('Admin@123', 12);
      await client.query(
        `INSERT INTO admins (username, password_hash) VALUES ($1, $2)`,
        ['admin', hash]
      );
      console.log('✓ Admin created → username: admin, password: Admin@123');
    } else {
      console.log('✓ Admin already exists');
    }

    console.log('✅ Database setup complete!');
  } catch (err) {
    console.error('✗ Failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

setup();
