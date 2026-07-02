const express = require('express');
const pool = require('../db/pool');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();

// GET all testimonials with optional featured filter (public)
router.get('/', async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const featured = req.query.featured === 'true';
  const offset = (page - 1) * limit;

  try {
    let countQuery = 'SELECT COUNT(*) AS total FROM testimonials';
    let selectQuery = 'SELECT id, name, role, company, rating, comment, is_featured, created_at FROM testimonials';
    const values = [];

    if (featured) {
      countQuery += ' WHERE is_featured = true';
      selectQuery += ' WHERE is_featured = true';
    }

    const countResult = await pool.query(countQuery);
    const total = Number(countResult.rows[0].total);

    const testimonials = await pool.query(
      `${selectQuery} ORDER BY created_at DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    res.json({ items: testimonials.rows, page, total, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    console.error('Testimonials load failed:', error);
    res.status(500).json({ error: 'Unable to load testimonials.' });
  }
});

// GET single testimonial (public)
router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const result = await pool.query(
      'SELECT id, name, role, company, rating, comment, is_featured FROM testimonials WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Testimonial not found.' });
    }

    res.json({ testimonial: result.rows[0] });
  } catch (error) {
    console.error('Testimonial load failed:', error);
    res.status(500).json({ error: 'Unable to load testimonial.' });
  }
});

// POST new testimonial (admin only, or public if email verified)
router.post('/', verifyAdmin, async (req, res) => {
  const { name, role, company, rating, comment } = req.body;

  if (!name || !role || !rating || !comment) {
    return res.status(400).json({ error: 'Name, role, rating, and comment are required.' });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO testimonials (name, role, company, rating, comment, is_featured, created_at)
       VALUES ($1, $2, $3, $4, $5, false, NOW())
       RETURNING id, name, role, company, rating, comment, is_featured, created_at`,
      [name.trim(), role.trim(), company ? company.trim() : '', rating, comment.trim()]
    );

    res.status(201).json({ testimonial: result.rows[0] });
  } catch (error) {
    console.error('Testimonial create failed:', error);
    res.status(500).json({ error: 'Unable to create testimonial.' });
  }
});

// PUT update testimonial (admin only)
router.put('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, role, company, rating, comment, is_featured } = req.body;

  if (!name || !role || !rating || !comment) {
    return res.status(400).json({ error: 'Name, role, rating, and comment are required.' });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }

  try {
    const result = await pool.query(
      `UPDATE testimonials SET name = $1, role = $2, company = $3, rating = $4, comment = $5, is_featured = $6
       WHERE id = $7 RETURNING id, name, role, company, rating, comment, is_featured`,
      [name.trim(), role.trim(), company ? company.trim() : '', rating, comment.trim(), is_featured || false, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Testimonial not found.' });
    }

    res.json({ testimonial: result.rows[0] });
  } catch (error) {
    console.error('Testimonial update failed:', error);
    res.status(500).json({ error: 'Unable to update testimonial.' });
  }
});

// DELETE testimonial (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const result = await pool.query('DELETE FROM testimonials WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Testimonial not found.' });
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error('Testimonial delete failed:', error);
    res.status(500).json({ error: 'Unable to delete testimonial.' });
  }
});

module.exports = router;
