# AppleMandi

AppleMandi is a marketplace for apple growers, mandi merchants, and buyers in Himachal Pradesh. It combines merchant listings and purchase requests with historical price guidance, shop reviews, and merchant worker tools.

## What the project provides

- **Marketplace:** browse merchant shops, locations, ratings, and active apple listings.
- **Merchant accounts:** register, sign in, edit profile and shop details, and upload an optional shop photo.
- **Listing management:** publish apple varieties with mandi, grade, quantity, unit, and asking price. Merchants can use suggested mandi and grade options, enter their own values, or publish without price guidance.
- **Price guidance:** a separate CatBoost service returns predicted low, median, and high prices from historical market reports. The app displays predictions by variety and market series.
- **Reviews:** visitors can leave a rating from 1 to 5 and a comment; merchant pages show the current review average and feedback.
- **Purchase requests:** buyers submit their contact details and requested quantity. Available stock is reserved and the merchant can accept, reject, or complete the request in the dashboard. Buyers and merchants arrange final quantity, price, payment, and delivery by phone. There is no online payment processing or buyer order history.
- **Worker operations:** merchants can register workers, record daily attendance, review the last 30 days of accrued payroll, and export a CSV.
- **Merchant access control:** listing, worker, attendance, payroll, and merchant order management are scoped to the signed-in merchant.

## Requirements

- Node.js 20.9 or newer and npm.
- MongoDB, running locally or available through a MongoDB connection URI.
- Python 3.11 recommended for the pricing service.
- Local historical price data for the pricing service. Price data files under `pricing-engine/data/` are excluded from Git; obtain and place the supported files there before starting the pricing service. The loader supports `mandi_daily_*.parquet` files and `himachal_model_schema_prices_2022_2025.csv`.
- Cloudinary credentials only if merchant photo uploads are needed.

## Configure the app

From the repository root, copy the example environment file and edit `applemandi/.env.local`:

```powershell
Copy-Item applemandi/.env.example applemandi/.env.local
```

Set these values in `applemandi/.env.local`:

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI. The example uses local MongoDB at `mongodb://127.0.0.1:27017/applemandi`. |
| `MERCHANT_SESSION_SECRET` | Yes | Random secret with at least 32 characters. Generate one with the command below. |
| `CLOUDINARY_CLOUD_NAME` | For photo uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | For photo uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For photo uploads | Cloudinary API secret. Keep it server-side. |
| `PRICING_ENGINE_URL` | Optional | Pricing service base URL. Defaults to `http://127.0.0.1:8001`. |

Generate a session secret and paste its output into `.env.local`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Do not commit `.env.local` or put secrets in variables prefixed with `NEXT_PUBLIC_`.

## Start the services locally

The web app and pricing service run separately. Start MongoDB before using the app.

### 1. Start the pricing service

From the repository root, create and activate a Python environment. In PowerShell:

```powershell
py -3.11 -m venv pricing-engine/venv
.\pricing-engine\venv\Scripts\python.exe -m pip install --upgrade pip
.\pricing-engine\venv\Scripts\python.exe -m pip install fastapi "uvicorn[standard]" pandas pyarrow catboost
.\pricing-engine\venv\Scripts\python.exe -m uvicorn main:app --reload --app-dir pricing-engine --port 8001
```

Keep this terminal open. The pricing service needs the historical data files described above. Its CatBoost model artifacts are stored in `pricing-engine/catboost_models/`.

### 2. Start the web app

In a second terminal, from the repository root:

```powershell
Set-Location applemandi
npm install

npm run dev
```

Create and configure `.env.local` before this step as described above. Open [http://localhost:3000](http://localhost:3000).

## Useful commands

Run these from the `applemandi/` directory:

```powershell
npm run dev      # Start the Next.js development server
npm run lint     # Run ESLint
npm test         # Run the automated unit tests
npm run build    # Build the production app
npm run start    # Serve the production build (run build first)
```

The test suite uses Node's built-in test runner and does not need MongoDB or the pricing service. See [TESTING.md](./TESTING.md) for coverage and current test limitations.

## Refreshing price models

The live pricing API reads the historical files in `pricing-engine/data/` when it starts. After updating that data, run the trainer from the pricing service directory, then restart the service:

```powershell
.\pricing-engine\venv\Scripts\python.exe .\pricing-engine\train_catboost_model.py
.\pricing-engine\venv\Scripts\python.exe -m uvicorn main:app --reload --app-dir pricing-engine --port 8001
```

The currently recorded training metadata ends at **2025-12-31**. Refresh the underlying reports and retrain before treating predictions as current market advice. Check the last report date shown with each prediction; older observations may make guidance stale.

## Main pages

| Route | Purpose |
| --- | --- |
| `/` | Landing page and entry points for buyers and merchants. |
| `/marketplace` | Browse merchant shops. |
| `/merchant/[id]` | View a merchant, listings, contact details, and reviews. |
| `/checkout?listingId=...` | Send a purchase request for an active listing. Final arrangements happen by phone. |
| `/onboarding` | Register a merchant account. |
| `/merchant/account` | Merchant sign-in, profile, listings, purchase requests, and reviews. |
| `/merchant/listings/new` | Create a listing under the signed-in merchant. |
| `/merchant/workers` | Manage workers, attendance, and payroll. |
| `/predictions` | Browse price predictions and compare varieties. |

## Main API areas

- `/api/merchants` and `/api/merchants/[id]`: merchant registration and public shop data.
- `/api/merchant/account` and `/api/merchant/login`: authenticated merchant profile and session management.
- `/api/listings` and `/api/listings/[id]`: listing creation and public listing details.
- `/api/orders` and `/api/merchant/orders`: guest purchase requests and merchant order actions.
- `/api/review`: merchant ratings and comments.
- `/api/workers`, `/api/workers/attendance`, and `/api/workers/payout`: merchant worker and payroll tools.
- `/api/pricing/options`, `/api/pricing/predict`, and `/api/pricing/predictions`: web app proxy routes for the pricing service.

## Project structure

```text
AppleMandi/
|-- applemandi/       # Next.js web app, API routes, models, and tests
`-- pricing-engine/   # FastAPI service, CatBoost artifacts, and local price data
```

The project currently has unit coverage for order rules and merchant authentication. Database-backed API integration tests and browser end-to-end tests have not been added yet.
