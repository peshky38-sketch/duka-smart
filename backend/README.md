
@'
# DukaSmart Backend

DukaSmart is a shop management system designed to simplify everyday business operations for small businesses. The backend provides authentication, inventory management, sales processing, expense tracking, business reports, and M-Pesa payment integration.

## Tech Stack

- Python 3
- Flask
- Flask-SQLAlchemy
- PostgreSQL
- Flask-Migrate
- Flask-JWT-Extended
- Safaricom Daraja API
- JWT Authentication

## API Endpoints

Base URL: `http://127.0.0.1:5000`

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/register` | Register a user and business |
| POST | `/api/login` | Authenticate a user |
| GET | `/api/profile` | Get the logged-in user's profile |

### Products

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/products` | Add a product |
| GET | `/api/products` | List products |
| GET | `/api/products/low-stock` | View low-stock products |
| GET | `/api/products/<product_id>` | Get a product |
| PUT | `/api/products/<product_id>` | Update a product |
| DELETE | `/api/products/<product_id>` | Delete a product |

### Categories

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/categories` | Add a category |
| GET | `/api/categories` | List categories |

### Suppliers

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/suppliers` | Add a supplier |
| GET | `/api/suppliers` | List suppliers |

### Sales

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/sales` | Record a sale |
| GET | `/api/sales` | View sales |

Sales processing validates product availability, calculates totals, records sale items, and automatically deducts sold quantities from inventory.

### Expenses

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/expenses` | Record an expense |
| GET | `/api/expenses` | List expenses |
| GET | `/api/expenses/<expense_id>` | View an expense |
| PUT | `/api/expenses/<expense_id>` | Update an expense |
| DELETE | `/api/expenses/<expense_id>` | Delete an expense |

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/stats` | Retrieve dashboard statistics |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/reports/sales` | View sales reports |
| GET | `/api/reports/profit` | View profit reports |

### M-Pesa Integration

DukaSmart integrates with Safaricom Daraja API to support STK Push payments.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/mpesa/stk-push` | Initiate an STK Push payment |
| GET | `/api/mpesa/status/<checkout_id>` | Check payment status |
| POST | `/api/mpesa/callback` | Receive payment results from Safaricom |

#### M-Pesa Payment Flow

1. An authenticated user initiates an STK Push request.
2. The backend validates the phone number and requested products.
3. A pending payment record is created in the database.
4. The backend obtains an access token from Safaricom.
5. The Daraja API receives the STK Push request.
6. The customer receives a payment prompt on their phone.
7. Safaricom sends transaction results to the configured callback URL.
8. The backend processes the payment result and records the corresponding sale when payment is successful.
9. The frontend can check the transaction status using the checkout ID.

The STK Push and status endpoints require JWT authentication. The Safaricom callback endpoint receives payment notifications without JWT authentication.

#### M-Pesa Environment Variables

Configure the following variables in your `.env` file:

- `MPESA_CONSUMER_KEY`
- `MPESA_CONSUMER_SECRET`
- `MPESA_SHORTCODE`
- `MPESA_PASSKEY`
- `MPESA_CALLBACK_URL`
- `MPESA_ENV`
- `MPESA_TRANSACTION_TYPE`

Use `sandbox` for development and `production` for live Daraja configuration. The callback URL must be publicly reachable over HTTPS.

Never commit API credentials or secret keys to GitHub.

## Setup and Installation

1. Clone the repository:

   `git clone https://github.com/peshky38-sketch/duka-smart.git`

2. Navigate into the backend directory:

   `cd duka-smart/backend`

3. Create a virtual environment:

   `python -m venv venv`

4. Activate the virtual environment:

   `venv\Scripts\activate`

5. Install dependencies:

   `pip install -r requirements.txt`

6. Create a `.env` file containing:

   - `SECRET_KEY`
   - `JWT_SECRET_KEY`
   - `DATABASE_URL`
   - M-Pesa environment variables when using M-Pesa integration.

7. Apply database migrations:

   `flask --app run.py db upgrade`

8. Start the Flask server:

   `python run.py`

The API will be available at `http://127.0.0.1:5000`.

## Authentication

Protected endpoints require a JWT access token.

Include the token in the request header:

`Authorization: Bearer <your_access_token>`

Obtain an access token by logging in through the authentication endpoint.

## Database

DukaSmart uses PostgreSQL for persistent storage and Flask-Migrate for database schema migrations.

The backend uses SQLAlchemy models to manage users, businesses, products, categories, suppliers, sales, sale items, expenses, stock movements, and M-Pesa payments.

## Error Handling

The API returns JSON responses with appropriate HTTP status codes for successful requests and errors, including validation failures, unauthorized access, missing resources, and server errors.

---

**DukaSmart - Simplifying everyday shop management.**
'@ | Set-Content -Path .\README.md -Encoding utf8
