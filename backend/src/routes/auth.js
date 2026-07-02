const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/register', verifyAdmin, async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    const existing = await pool.query('SELECT id FROM admins WHERE username = $1', [username.trim()]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Username already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      'INSERT INTO admins (username, password_hash) VALUES ($1, $2) RETURNING id, username',
      [username.trim(), passwordHash]
    );

    res.status(201).json({ admin: result.rows[0], message: 'Admin account created successfully.' });
  } catch (error) {
    console.error('Admin registration failed:', error);
    res.status(500).json({ error: 'Unable to create admin account.' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const result = await pool.query('SELECT id, username, password_hash FROM admins WHERE username = $1', [username.trim()]);
    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const admin = result.rows[0];
    const isValid = await bcrypt.compare(password, admin.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign({ role: 'admin', username: admin.username, id: admin.id }, process.env.JWT_SECRET, {
      expiresIn: '2h'
    });

    res.json({ token, expiresIn: 7200 });
  } catch (error) {
    console.error('Auth login failed:', error);
    res.status(500).json({ error: 'Unable to authenticate admin.' });
  }
});

router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

module.exports = router;
