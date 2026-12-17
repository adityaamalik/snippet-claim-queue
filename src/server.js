const express = require('express');
const { Pool } = require('pg');
const { runChecks } = require('./checks');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5433/snippets',
  max: 20,
});

const app = express();
app.use(express.json());

app.post('/snippets/claim', async (req, res) => {
  const { annotatorId } = req.body ?? {};
  if (!annotatorId) return res.status(400).json({ error: 'annotatorId is required' });

  const { rows } = await pool.query(
    "SELECT id FROM snippets WHERE status = 'pending' ORDER BY id LIMIT 1"
  );
  if (!rows.length) return res.sendStatus(204);

  const result = await pool.query(
    "UPDATE snippets SET status = 'assigned', assigned_to = $1 WHERE id = $2 RETURNING id, code",
    [annotatorId, rows[0].id]
  );
  res.json(result.rows[0]);
});

app.post('/snippets/:id/submit', async (req, res) => {
  const id = Number(req.params.id);
  const { annotatorId, code } = req.body ?? {};
  if (!Number.isInteger(id) || !annotatorId || typeof code !== 'string') {
    return res.status(400).json({ error: 'valid id, annotatorId and code are required' });
  }

  const { rows } = await pool.query(
    "UPDATE snippets SET edited_code = $1, status = 'submitted' WHERE id = $2 RETURNING id",
    [code, id]
  );
  if (!rows.length) return res.status(404).json({ error: 'snippet not found' });
  res.json({ id, warnings: runChecks(code) });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'internal error' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`listening on ${port}`));
