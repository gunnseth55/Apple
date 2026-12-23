# Automated tests

Run the automated unit tests from the `applemandi` directory:

```bash
npm test
```

The suite uses Node.js's built-in test runner and does not need MongoDB, the pricing service, or third-party test packages.

## Current coverage

`tests/order-domain.test.mjs` covers purchase request input validation and normalization, order total calculation, allowed merchant order status transitions, password hashing and verification, and merchant session signature validation. The order checks exercise shared business logic used by the order API routes.

API integration tests against MongoDB and end-to-end browser tests are not included yet. Those need an isolated test database and a browser test setup so they can run without touching development data.
