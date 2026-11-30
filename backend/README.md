# DukaSmart Backend

DukaSmart is a shop management system designed to make everyday business operations easier. The backend handles user authentication, inventory, sales, expenses, and business reports.

## Tech Stack

- Python and Flask
- Flask-SQLAlchemy
- PostgreSQL
- Flask-Migrate
- JWT Authentication

## API Endpoints

Base URL: `http://127.0.0.1:5000`

### Authentication

- `POST /api/register` – Register a user
- `POST /api/login` – Log in
- `GET /api/profile` – Get the logged-in user's profile
- `PUT /api/profile` – Update profile details
- `POST /api/profile/change-password` – Change password

### Products

- `POST /api/products` – Add a product
- `GET /api/products` – List products
- `GET /api/products/low-stock` – View low-stock products
- `GET /api/products/<product_id>` – Get a product
- `PUT /api/products/<product_id>` – Update a product
- `DELETE /api/products/<product_id>` – Delete a product

### Categories

- `POST /api/categories` – Add a category
- `GET /api/categories` – List categories

### Suppliers

- `POST /api/suppliers` – Add a supplier
- `GET /api/suppliers` – List suppliers

### Sales

- `POST /api/sales` – Record a sale
- `GET /api/sales` – View sales

### Expenses

- `POST /api/expenses` – Record an expense
- `GET /api/expenses` – List expenses
- `GET /api/expenses/<expense_id>` – View an expense
- `PUT /api/expenses/<expense_id>` – Update an expense
- `DELETE /api/expenses/<expense_id>` – Delete an expense

### Dashboard

- `GET /api/dashboard/stats` – Get dashboard statistics

### Reports

- `GET /api/reports/sales` – View sales reports
- `GET /api/reports/profit` – View profit reports

### M-Pesa

DukaSmart integrates with the Safaricom Daraja API to support M-Pesa STK Push payments. Customers receive a payment prompt on their phones, allowing them to complete payments for their purchases.

Available Endpoints

POST /api/mpesa/stk-push – Initiate an STK Push payment for sale items.

GET /api/mpesa/status/<checkout_id> – Check the payment and sale status using the checkout request ID.

POST /api/mpesa/callback – Receive and process payment notifications from Safaricom.

Payment Flow

The authenticated user submits a payment request with the customer's phone number and sale items.

The backend validates the phone number, products, and requested quantities.

A pending payment record is created in the database.

The backend obtains an access token from Safaricom and sends the STK Push request.

The customer receives a payment prompt on their phone.

Safaricom sends the transaction result to the configured callback URL.

The backend processes the callback, updates the payment status, and records the sale after successful payment processing.

The frontend can check the payment status using the checkout ID.

Configuration

Add the following environment variables to your .env file:

MPESA_CONSUMER_KEY – Daraja consumer key.

MPESA_CONSUMER_SECRET – Daraja consumer secret.

MPESA_SHORTCODE – Business shortcode.

MPESA_PASSKEY – STK Push passkey.

MPESA_CALLBACK_URL – Public HTTPS callback URL.

MPESA_ENV – Set to sandbox or production.

MPESA_TRANSACTION_TYPE – Set to CustomerPayBillOnline.

Security and Validation

STK Push and payment-status endpoints require JWT authentication.

The callback endpoint does not require JWT because Safaricom sends server-to-server notifications.

Kenyan phone numbers are validated and normalized before processing.

Payment records are associated with the relevant business.

API credentials and secret values must be kept private and excluded from GitHub.
## Setup

1. Navigate into `backend`.
2. Create and activate a virtual environment:

   Linux/macOS: `python3 -m venv .venv && . .venv/bin/activate`

3. Install dependencies (the checked-in requirements file is UTF-8):

   `pip install -r requirements.txt`

4. Copy `.env.example` to `.env` and replace the placeholder values for `SECRET_KEY` and `JWT_SECRET_KEY` with different, long random secrets. Set `DATABASE_URL` if needed. SQLite is used by default; PostgreSQL URLs are also supported. The API refuses to start with missing or example signing secrets, preventing account creation from succeeding before token generation fails.

5. Apply database migrations:

   `flask --app run.py db upgrade`

6. Start the server:

   `python run.py`

The API will be available at `http://127.0.0.1:5000`.

Run the backend API tests with `python -m unittest discover -s tests -v`.

## Authentication

Protected endpoints require a JWT access token. Include it in the request header:

`Authorization: Bearer <your_access_token>`

---

**DukaSmart — Simplifying everyday shop management.**
