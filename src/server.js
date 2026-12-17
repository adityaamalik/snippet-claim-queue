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

  // One statement, so no other request can run between finding a snippet and assigning it.
  // FOR UPDATE locks the chosen row; SKIP LOCKED makes concurrent claims move on to the next
  // free row instead of waiting for (and then losing) the same one, so snippets still go out in id order.
  // A snippet whose 30 minute lease ran out (annotator left) can be claimed again.
  const { rows } = await pool.query(
    `UPDATE snippets
     SET status = 'assigned', assigned_to = $1, lease_expires_at = now() + interval '30 minutes'
     WHERE id = (
       SELECT id FROM snippets
       WHERE status = 'pending' OR (status = 'assigned' AND lease_expires_at < now())
       ORDER BY id
       LIMIT 1
       FOR UPDATE SKIP LOCKED
     )
     RETURNING id, code`,
    [annotatorId]
  );
  if (!rows.length) return res.sendStatus(204);
  res.json(rows[0]);
});

app.post('/snippets/:id/submit', async (req, res) => {
  const id = Number(req.params.id);
  const { annotatorId, code } = req.body ?? {};
  if (!Number.isInteger(id) || !annotatorId || typeof code !== 'string') {
    return res.status(400).json({ error: 'valid id, annotatorId and code are required' });
  }

  const { rows } = await pool.query(
    `UPDATE snippets SET edited_code = $1, status = 'submitted'
     WHERE id = $2 AND status = 'assigned' AND assigned_to = $3
     RETURNING id`,
    [code, id, annotatorId]
  );
  if (!rows.length) return res.status(409).json({ error: 'snippet is not assigned to you' });
  res.json({ id, warnings: runChecks(code) });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'internal error' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`listening on ${port}`));
