const express = require('express');
const pool = require('../db/pool');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/', async (req, res) => {
  const { name, email, phone, company, country, job_title, job_details } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO enquiries (name, email, phone, company, country, job_title, job_details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, email, phone, company, country, job_title, job_details, status, created_at`,
      [name.trim(), email.trim(), phone?.trim() || '', company?.trim() || '', country?.trim() || '', job_title?.trim() || '', job_details?.trim() || '']
    );

    res.status(201).json({ enquiry: result.rows[0] });
  } catch (error) {
    console.error('Enquiry save failed:', error);
    res.status(500).json({ error: 'Unable to save enquiry.' });
  }
});

router.get('/', verifyAdmin, async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const statusFilter = req.query.status;
  const offset = (page - 1) * limit;

  try {
    const values = [];
    let filterSql = '';

    if (statusFilter) {
      values.push(statusFilter);
      filterSql = 'WHERE status = $1';
    }

    const countResult = await pool.query(`SELECT COUNT(*) AS total FROM enquiries ${filterSql}`, values);
    const total = Number(countResult.rows[0].total);

    if (statusFilter) {
      values.push(limit, offset);
    } else {
      values.push(limit, offset);
    }

    const limitIndex = values.length - 1;
    const offsetIndex = values.length;

    const enquiries = await pool.query(
      `SELECT id, name, email, phone, company, country, job_title, job_details, status, created_at
       FROM enquiries ${filterSql} ORDER BY created_at DESC LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      values
    );

    res.json({ data: enquiries.rows, total, page, limit });
  } catch (error) {
    console.error('Enquiries load failed:', error);
    res.status(500).json({ error: 'Unable to load enquiries.' });
  }
});

router.patch('/:id/status', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { status } = req.body;
  const allowed = ['new', 'in-progress', 'resolved', 'archived'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status provided.' });
  }

  try {
    const result = await pool.query(
      'UPDATE enquiries SET status = $1 WHERE id = $2 RETURNING id, status',
      [status, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }

    res.json({ enquiry: result.rows[0] });
  } catch (error) {
    console.error('Status update failed:', error);
    res.status(500).json({ error: 'Unable to update enquiry status.' });
  }
});

router.delete('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const result = await pool.query('DELETE FROM enquiries WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }

    res.json({ message: 'Enquiry deleted successfully.' });
  } catch (error) {
    console.error('Enquiry delete failed:', error);
    res.status(500).json({ error: 'Unable to delete enquiry.' });
  }
});

module.exports = router;
