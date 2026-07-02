require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

async function init() {
  try {
    // Create enquiries table
    console.log('Creating enquiries table...');
    await pool.query(`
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
    console.log('✓ Enquiries table created successfully');

    // Create admins table
    console.log('Creating admins table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✓ Admins table created successfully');

    // Check if admin already exists
    console.log('Checking for existing admin user...');
    const result = await pool.query(
      'SELECT * FROM admins WHERE username = $1',
      ['admin']
    );

    if (result.rows.length === 0) {
      // Hash password and insert default admin
      const passwordHash = await bcrypt.hash('Admin@123', 12);
      console.log('Hashing password with bcrypt (cost factor: 12)...');
      
      await pool.query(
        `INSERT INTO admins (username, password_hash, created_at)
         VALUES ($1, $2, NOW())`,
        ['admin', passwordHash]
      );
      console.log('✓ Default admin account seeded (username: admin, password: Admin@123)');
    } else {
      console.log('✓ Admin user already exists, skipping seed');
    }

    console.log('\n✓ Database setup complete and ready to use!');
    process.exit(0);
  } catch (error) {
    console.error('✗ Database setup failed:', error.message);
    process.exit(1);
  }
}

init();
