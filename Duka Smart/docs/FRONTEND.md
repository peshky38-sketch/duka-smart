# DukaSmart frontend documentation

React 18 + Vite single-page app in `Duka Smart/`. It talks to the Flask API in `backend/` over REST/JSON.

## Run it
```
cd "Duka Smart"
npm ci
cp .env.example .env.local
npm run dev          # http://localhost:5173
npm test             # frontend unit tests
npm run build        # production build in dist/
```

In a second terminal, start the API:
```
cd backend
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
flask --app run.py db upgrade
python run.py
```

## Settings (.env)
| Variable | Meaning |
|---|---|
| `VITE_API_URL` | Flask API base URL; defaults to `http://127.0.0.1:5000` |

## GitHub Pages deployment

The workflow at `.github/workflows/deploy-pages.yml` builds this frontend with the `/duka-smart/` base path and deploys `dist/` when changes are pushed to `main`. Set the repository's Pages source to **GitHub Actions**.

Pages serves only static frontend files. For API features in the deployed app, deploy the Flask backend separately. A Render Blueprint is provided in the repository's `render.yaml`; after it deploys, add the API service's public HTTPS base URL (without `/api`) as the repository Actions variable `VITE_API_URL` under **Settings → Secrets and variables → Actions → Variables**. The backend already allows `https://peshky38-sketch.github.io` through CORS. The Pages build fails with a clear error if the variable is missing or is not HTTPS. After setting it, rerun the deployment workflow. The Blueprint uses Render's free PostgreSQL, which is temporary and deleted after 30 days unless upgraded; upgrade or migrate to persistent storage before using real shop data. Local development keeps the `/` base path and localhost API default.

## Pages
| Route | Page | Jira task |
|---|---|---|
| `/` | Public home page | extra |
| `/login`, `/register` | Authentication | SBRR-18 |
| `/` | Dashboard | SBRR-19 |
| `/inventory` | Inventory, add/edit/delete products, barcode lookup | SBRR-20, 21 |
| `/sales` | Record a sale | SBRR-22 |
| `/expenses` | Expenses | SBRR-23 |
| `/transactions` | Sales history | SBRR-24 |
| `/reports` | Reports and charts | SBRR-25 |
| `/suppliers` | Suppliers and WhatsApp reorder | extra |
| `/notifications` | Low-stock and new-sale notifications | extra |
| `/profile`, `/settings` | Profile, photo, dark mode, log out | extra |
| any other address | Page not found | extra |
| all pages | Layout, sidebar, top bar | SBRR-17 |
| `src/api.js` | Backend connection | SBRR-26 |

## Active folder structure
```
 Duka Smart/
├── docs/                    frontend and integration documentation
├── e2e/                     browser acceptance test
├── src/
│   ├── main.jsx             router and protected pages
│   ├── api.js, useShop.js   backend requests and shared page data
│   ├── components/          shared navigation, forms and barcode scanner
│   ├── pages/               one file per screen
│   └── __tests__/           Vitest unit tests
└── package.json
```

## How data flows
The running app starts at `src/main.jsx`. Screens use `useShop()` to load the Flask API through `src/api.js`; pages call its REST helpers for writes and reload data after successful updates.

## Business rules in the code
| Rule (project doc) | Where |
|---|---|
| A sale reduces stock automatically | `POST /api/sales` in the Flask backend |
| A sale cannot exceed available stock | `add` and `change` in `pages/Sales.jsx` |
| Low stock when quantity <= minimum | Dashboard and inventory screens |
| Gross profit = revenue - cost of goods | Saved sale-item costs in the backend |
| Net profit = gross profit - expenses | Dashboard and Reports pages |
| Users only see their own data | JWT sent in `src/api.js`, enforced by the backend |

## Barcode scanning
Use a USB or Bluetooth scanner (it types the code) or the phone camera (`BarcodeScanner.jsx`, built on `@zxing/browser`). The camera works only on HTTPS pages or `localhost`.

## Backend endpoints the frontend uses
Core: `POST /api/register`, `POST /api/login`, `GET/POST /api/products`, `PUT/DELETE /api/products/<id>`, `GET/POST /api/sales`, `GET/POST/PUT/DELETE /api/expenses`.
Additional endpoints: `GET/PUT /api/profile`, `POST /api/profile/change-password`, `GET/POST /api/suppliers`, `GET /api/reports/profit`, and the three M-Pesa endpoints in `MPESA-BACKEND.md`.
Product fields also include an optional `barcode`.

## Common problems
| Message | Cause and fix |
|---|---|
| Failed to resolve import | Wrong file name capitals, or a package is missing: run `npm install` |
| Blank page after login | Open the browser console (F12) and read the first red error |
| Every request fails | Backend not running, or `VITE_API_URL` points to the wrong host/port |

## Screenshots
Taken from the running app in demo mode. Retake them with your own data before submitting.

**Landing page**

![Landing page](screenshots/01-landing.png)

**Login**

![Login](screenshots/02-login.png)

**Register**

![Register](screenshots/03-register.png)

**Dashboard**

![Dashboard](screenshots/04-dashboard.png)

**Inventory**

![Inventory](screenshots/05-inventory.png)

**Add product form with barcode lookup**

![Add product form with barcode lookup](screenshots/06-add-product.png)

**Sales**

![Sales](screenshots/07-sales.png)

**M-Pesa payment prompt**

![M-Pesa payment prompt](screenshots/08-mpesa-prompt.png)

**Sale completed with M-Pesa receipt**

![Sale completed with M-Pesa receipt](screenshots/09-sale-completed.png)

**Expenses**

![Expenses](screenshots/10-expenses.png)

**Transactions**

![Transactions](screenshots/11-transactions.png)

**Reports**

![Reports](screenshots/12-reports.png)

**Suppliers and WhatsApp reorder**

![Suppliers and WhatsApp reorder](screenshots/13-suppliers.png)

**Notifications**

![Notifications](screenshots/14-notifications.png)

**Profile**

![Profile](screenshots/15-profile.png)

**Search**

![Search](screenshots/16-search.png)

**Page not found**

![Page not found](screenshots/17-not-found.png)

**Dashboard in dark mode**

![Dashboard in dark mode](screenshots/18-dashboard-dark.png)

**Settings in dark mode**

![Settings in dark mode](screenshots/19-settings-dark.png)

**Phone: dashboard**

![Phone: dashboard](screenshots/20-mobile-dashboard.png)

**Phone: sales**

![Phone: sales](screenshots/21-mobile-sales.png)

**Phone: inventory**

![Phone: inventory](screenshots/22-mobile-inventory.png)

