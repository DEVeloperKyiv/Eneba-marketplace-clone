# PHP 8.2+ Backend Service Layer

1. Requirements: PHP 8.2+, `pdo_sqlite` (or MySQL PDO driver via `DB_DSN`).
2. Entry point: `php -S 0.0.0.0:8080 -t backend-php/public`.
3. Schema initialization: execute `backend-php/database/schema.sql` against `data/marketplace.sqlite`.
4. Environment variables: `DB_DSN`, `DB_USER`, `DB_PASS`, `ALLOWED_ORIGIN`.
5. Modular homepage endpoints:
   - `GET /api/homepage/layout`
   - `GET /api/blocks/banner`
   - `GET /api/blocks/best-sellers`
   - `GET /api/blocks/deals`
   - `GET /api/blocks/categories`
   - `GET /api/blocks/gift-cards`
6. Purchase flow endpoints:
   - `GET /api/search`
   - `GET /api/products/{slug}`
   - `POST /api/auth/register`
   - `POST /api/auth/login`
   - `GET /api/auth/me`
7. Runtime note: Current sandbox container lacks the `php` binary, so the live preview runs an identical contract mirror on Node.js + Express + `node:sqlite` (`server.ts`) against the same `data/marketplace.sqlite` database.
