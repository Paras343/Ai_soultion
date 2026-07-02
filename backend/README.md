# AI Solutions Backend

This backend service provides simple API endpoints for the AI Solutions app and stores contact enquiries in PostgreSQL.

## Setup

1. Copy `.env.example` to `.env`.
2. Set your PostgreSQL connection values.
3. Create the database if it does not exist.
4. Run `npm install`.
5. Run `npm run init-db` to create the `contacts` table.

## Run

- `npm run dev` to start the backend server.
- `npm run start` to start the server in production mode.

## API Endpoints

- `GET /health`
- `POST /admin/login`
- `POST /users/register`
- `POST /users/login`
- `GET /me`
- `GET /contacts` (admin only)
- `POST /contacts`
- `GET /services`
- `GET /reviews`
- `GET /projects`

## Notes

Use pgAdmin or any PostgreSQL client to inspect the `ai_solutions` database, the `contacts` table, and the `users` table.

Admin login is handled through `POST /admin/login`; regular user authentication is handled through `POST /users/login` and `POST /users/register`.
