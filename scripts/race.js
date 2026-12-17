// Seeds 500 snippets, fires 100 claims at once, and counts snippets handed out more than once.
const { Pool } = require('pg');

const API = process.env.API_URL || 'http://localhost:3000';
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5433/snippets',
});

async function claim(annotatorId) {
  const res = await fetch(`${API}/snippets/claim`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ annotatorId }),
  });
  return (await res.json()).id;
}

async function main() {
  await pool.query('TRUNCATE snippets RESTART IDENTITY');
  await pool.query(`
    INSERT INTO snippets (external_id, code)
    SELECT 'ext-' || n, 'function add' || n || '(a, b) { return a + b; }'
    FROM generate_series(1, 500) AS n`);

  const ids = await Promise.all(Array.from({ length: 100 }, (_, i) => claim(`annotator-${i}`)));
  const unique = new Set(ids).size;
  console.log(`${ids.length} claims, ${unique} unique snippets, ${ids.length - unique} duplicates`);
  await pool.end();
  process.exitCode = unique === ids.length ? 0 : 1;
}

main();
