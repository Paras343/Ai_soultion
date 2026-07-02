const express = require('express');
const pool = require('../db/pool');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();

// GET all events with filtering for past/upcoming (public)
router.get('/', async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const isPast = req.query.isPast;
  const offset = (page - 1) * limit;

  try {
    let countQuery = 'SELECT COUNT(*) AS total FROM events';
    let selectQuery = 'SELECT id, title, description, event_date, image_url, is_past, created_at FROM events';
    const values = [];

    if (isPast !== undefined) {
      const isPastBool = isPast === 'true';
      countQuery += ' WHERE is_past = $1';
      selectQuery += ' WHERE is_past = $1';
      values.push(isPastBool);
    }

    const countResult = await pool.query(countQuery, values);
    const total = Number(countResult.rows[0].total);

    const queryParams = [...values, limit, offset];
    const queryIndex = values.length;
    const events = await pool.query(
      `${selectQuery} ORDER BY event_date DESC LIMIT $${queryIndex + 1} OFFSET $${queryIndex + 2}`,
      queryParams
    );

    res.json({ items: events.rows, page, total, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    console.error('Events load failed:', error);
    res.status(500).json({ error: 'Unable to load events.' });
  }
});

// GET single event (public)
router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const result = await pool.query(
      'SELECT id, title, description, event_date, image_url, is_past, created_at FROM events WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    res.json({ event: result.rows[0] });
  } catch (error) {
    console.error('Event load failed:', error);
    res.status(500).json({ error: 'Unable to load event.' });
  }
});

// POST new event (admin only)
router.post('/', verifyAdmin, async (req, res) => {
  const { title, description, event_date, image_url } = req.body;

  if (!title || !event_date) {
    return res.status(400).json({ error: 'Title and event_date are required.' });
  }

  try {
    const eventDate = new Date(event_date);
    const isPast = eventDate < new Date();

    const result = await pool.query(
      `INSERT INTO events (title, description, event_date, image_url, is_past, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
       RETURNING id, title, description, event_date, image_url, is_past, created_at`,
      [title.trim(), description || '', event_date, image_url || '', isPast]
    );

    res.status(201).json({ event: result.rows[0] });
  } catch (error) {
    console.error('Event create failed:', error);
    res.status(500).json({ error: 'Unable to create event.' });
  }
});

// PUT update event (admin only)
router.put('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, description, event_date, image_url } = req.body;

  if (!title || !event_date) {
    return res.status(400).json({ error: 'Title and event_date are required.' });
  }

  try {
    const eventDate = new Date(event_date);
    const isPast = eventDate < new Date();

    const result = await pool.query(
      `UPDATE events SET title = $1, description = $2, event_date = $3, image_url = $4, is_past = $5, updated_at = NOW()
       WHERE id = $6 RETURNING id, title, description, event_date, image_url, is_past`,
      [title.trim(), description || '', event_date, image_url || '', isPast, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    res.json({ event: result.rows[0] });
  } catch (error) {
    console.error('Event update failed:', error);
    res.status(500).json({ error: 'Unable to update event.' });
  }
});

// DELETE event (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const result = await pool.query('DELETE FROM events WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error('Event delete failed:', error);
    res.status(500).json({ error: 'Unable to delete event.' });
  }
});

module.exports = router;
