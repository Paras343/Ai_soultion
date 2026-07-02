const express = require('express');
const pool = require('../db/pool');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();

// GET all articles (public)
router.get('/', async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const offset = (page - 1) * limit;

  try {
    const countResult = await pool.query('SELECT COUNT(*) AS total FROM articles WHERE published_at IS NOT NULL');
    const total = Number(countResult.rows[0].total);

    const articles = await pool.query(
      `SELECT id, title, slug, content, category, author, published_at, created_at
       FROM articles WHERE published_at IS NOT NULL
       ORDER BY published_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json({ items: articles.rows, page, total, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    console.error('Articles load failed:', error);
    res.status(500).json({ error: 'Unable to load articles.' });
  }
});

// GET single article by slug (public)
router.get('/:slug', async (req, res) => {
  const { slug } = req.params;

  try {
    const result = await pool.query(
      'SELECT id, title, slug, content, category, author, published_at FROM articles WHERE slug = $1 AND published_at IS NOT NULL',
      [slug]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Article not found.' });
    }

    res.json({ article: result.rows[0] });
  } catch (error) {
    console.error('Article load failed:', error);
    res.status(500).json({ error: 'Unable to load article.' });
  }
});

// POST new article (admin only)
router.post('/', verifyAdmin, async (req, res) => {
  const { title, slug, content, category, author } = req.body;

  if (!title || !slug || !content || !category) {
    return res.status(400).json({ error: 'Title, slug, content, and category are required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO articles (title, slug, content, category, author, published_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW(), NOW())
       RETURNING id, title, slug, content, category, author, published_at, created_at`,
      [title.trim(), slug.trim(), content.trim(), category.trim(), author ? author.trim() : 'AI-Solutions']
    );

    res.status(201).json({ article: result.rows[0] });
  } catch (error) {
    console.error('Article create failed:', error);
    res.status(500).json({ error: 'Unable to create article.' });
  }
});

// PUT update article (admin only)
router.put('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, content, category, author } = req.body;

  if (!title || !content || !category) {
    return res.status(400).json({ error: 'Title, content, and category are required.' });
  }

  try {
    const result = await pool.query(
      `UPDATE articles SET title = $1, content = $2, category = $3, author = $4, updated_at = NOW()
       WHERE id = $5 RETURNING id, title, slug, content, category, author, published_at`,
      [title.trim(), content.trim(), category.trim(), author ? author.trim() : 'AI-Solutions', id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Article not found.' });
    }

    res.json({ article: result.rows[0] });
  } catch (error) {
    console.error('Article update failed:', error);
    res.status(500).json({ error: 'Unable to update article.' });
  }
});

// DELETE article (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    const result = await pool.query('DELETE FROM articles WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Article not found.' });
    }

    res.json({ deleted: true });
  } catch (error) {
    console.error('Article delete failed:', error);
    res.status(500).json({ error: 'Unable to delete article.' });
  }
});

module.exports = router;
