# snippet-review-queue

This is a representation of a real problem I tackled in a production system. It contains no original code or data.

Annotators claim AI-written code snippets in order, review them, and submit edits. Submit runs three checks (line length, leftover `console.log`, TODO comments) and returns them as warnings.

- `POST /snippets/claim` `{ annotatorId }` returns the next snippet, or 204 when none are left
- `POST /snippets/:id/submit` `{ annotatorId, code }` saves the edit and returns warnings

## Run

```sh
docker compose up -d
npm install
npm start
npm run race   # in a second terminal
```

`npm run race` seeds 500 snippets and fires 100 claims at once. On `main` some snippets are handed to more than one annotator.

The fix is on `fix/duplicate-assignment`. It adds a migration, so recreate the database first with `docker compose down -v && docker compose up -d`. After that every claim gets a different snippet.
