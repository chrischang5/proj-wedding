# proj-wedding

- `frontend/`: Next.js, React, TypeScript, Tailwind (npm)
- `backend/`: Django (uv)

## Setup

Requires Node, [uv](https://docs.astral.sh/uv/) and [PostgreSQL](https://www.postgresql.org/download/).

Create the database:

```
createdb -U postgres proj_wedding
```

Copy `backend/.env.example` to `backend/.env` and set `DB_PASSWORD`. Then:

```
cd backend
uv sync
uv run manage.py migrate
uv run manage.py createsuperuser

cd ../frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local`.

## Run

Use two terminals:

```
cd backend
uv run manage.py runserver
```

```
cd frontend
npm run dev
```

- Site: http://localhost:3000
- Django admin: http://127.0.0.1:8000/admin/

## Check

```
cd backend
uv run manage.py test
uv run ruff check
```

```
cd frontend
npm run lint
npm run build
npm run test:e2e
```

`test:e2e` builds the site and starts Django on a fresh test database loaded from `backend/invitation/fixtures/e2e.json`. The first run needs `npx playwright install chromium`.
