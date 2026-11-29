# M-Pesa integration

The Flask backend in `backend/app/routes/mpesa.py` handles Daraja STK Push, callbacks, payment status, and recording the paid sale. The frontend must not call `POST /api/sales` for an M-Pesa cart: the backend creates the sale after it verifies payment.

## Endpoints

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/mpesa/stk-push` | JWT | Send a prompt. Body: `{ "phone": "0712345678", "items": [{ "product_id": 4, "quantity": 2 }] }`. The server calculates the amount from current product prices. |
| GET | `/api/mpesa/status/<checkout_id>` | JWT | Check payment status. States include `pending`, `paid`, `failed`, and `paid_review`; `paid` includes `sale_id`. |
| POST | `/api/mpesa/callback` | Public callback | Safaricom sends the payment result. |

The backend validates the phone, item quantities, current stock, payment amount, callback reference, receipt, and payer phone. M-Pesa totals must be whole KES. A sale and stock deduction happen once only after the payment is verified.

## Configuration

Create `backend/.env` from `backend/.env.example`. Obtain Daraja sandbox credentials from [Safaricom Daraja](https://developer.safaricom.co.ke) and set these server-only values:

```env
MPESA_ENV=sandbox
MPESA_CONSUMER_KEY=...
MPESA_CONSUMER_SECRET=...
MPESA_SHORTCODE=...
MPESA_PASSKEY=...
MPESA_CALLBACK_URL=https://YOUR-PUBLIC-HOST/api/mpesa/callback
MPESA_TRANSACTION_TYPE=CustomerPayBillOnline
```

The callback must be reachable over HTTPS. For local testing, expose the Flask server on port 5000 through a trusted HTTPS tunnel and use the public callback URL. Never put Daraja credentials in frontend environment files or commit them.

Without all required credentials and a valid HTTPS callback URL, the endpoint responds with a clear configuration error; the running app does not simulate successful payments. Daraja sandbox limitations may also prevent prompts from reaching real phones.

## Local checks

Start the backend with `python run.py`, the frontend with `npm run dev`, then use a valid sandbox setup to exercise the prompt and callback. Core API regression tests run without Daraja credentials:

```sh
cd backend
python -m unittest discover -s tests -v
```
