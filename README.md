# Mini Checkout

React, Node.js (Express) and PostgreSQL behind Nginx, with Docker, GitHub Actions and Terraform for AWS.


## Run
    docker compose up --build

Open http://localhost:8080. Migrations run on start.

## Test
    docker compose up -d db
    cd server && npm ci
    DATABASE_URL=postgres://shop:shop@localhost:5432/shop npm test
    cd ../web && npm ci && npm test

API tests create their own products, so use a development database.

## API
| Method | Path | Notes |
|---|---|---|
| GET | /api/products | catalog |
| POST | /api/orders | `{items:[{productId,quantity}]}`, `Idempotency-Key` header (UUID) |
| GET | /api/orders/:id | |
| PATCH | /api/orders/:id/status | `paid` or `cancelled` |


## Decisions
- Money is stored as integer cents and calculated only on the server.
- Product rows are locked (`FOR UPDATE`, in id order) to prevent overselling and deadlocks.
- Idempotency keys make retries safe.

## Limitations
No authentication, payments or HTTPS. The database runs on the same instance as the app.

