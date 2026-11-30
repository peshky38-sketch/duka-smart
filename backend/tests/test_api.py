import os
import unittest
from unittest.mock import patch

from app import create_app
from app.extensions import db
from app.models import MpesaPayment, StockMovement, User
from app.routes.expenses import get_user_business


class ApiIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        os.environ["SECRET_KEY"] = "test-secret-key-with-at-least-thirty-two-characters"
        os.environ["JWT_SECRET_KEY"] = "test-jwt-secret-with-at-least-thirty-two-characters"
        cls.app = create_app({
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite://",
            "JWT_SECRET_KEY": "test-jwt-secret-with-at-least-thirty-two-characters",
        })

    def setUp(self):
        with self.app.app_context():
            db.drop_all()
            db.create_all()
        self.client = self.app.test_client()
        response = self.client.post(
            "/api/register",
            json={
                "username": "Shop Owner",
                "email": "owner@example.test",
                "password": "secure-pass-123",
                "business_name": "Corner Shop",
                "business_type": "Retail",
                "currency": "KES",
                "business_email": "owner@example.test",
                "phone_number": "0712345678",
                "business_address": "Nairobi",
                "business_logo": "",
            },
        )
        self.assertEqual(response.status_code, 201)
        login = self.client.post(
            "/api/login",
            json={"email": "owner@example.test", "password": "secure-pass-123"},
        )
        self.assertEqual(login.status_code, 200)
        self.headers = {"Authorization": f"Bearer {login.json['access_token']}"}

    def create_product(self, quantity=4):
        category = self.client.post(
            "/api/categories",
            json={"category_name": "Groceries"},
            headers=self.headers,
        )
        supplier = self.client.post(
            "/api/suppliers",
            json={"supplier_name": "Local Supplier"},
            headers=self.headers,
        )
        product = self.client.post(
            "/api/products",
            json={
                "name": "Rice",
                "description": "Pishori rice",
                "sku": "RICE-1",
                "barcode": "6161100000555",
                "buying": 20,
                "selling": 40,
                "quantity": quantity,
                "threshold": 2,
                "category": category.json["category"]["id"],
                "supplier": supplier.json["supplier"]["id"],
            },
            headers=self.headers,
        )
        self.assertEqual(product.status_code, 201)
        return product.json["id"]

    def test_app_requires_configured_signing_secrets(self):
        with patch.dict(os.environ, {"SECRET_KEY": "", "JWT_SECRET_KEY": ""}):
            with self.assertRaisesRegex(RuntimeError, "SECRET_KEY, JWT_SECRET_KEY"):
                create_app({
                    "TESTING": True,
                    "SQLALCHEMY_DATABASE_URI": "sqlite://",
                })

    def test_github_pages_origin_can_call_api(self):
        origin = "https://peshky38-sketch.github.io"
        response = self.client.get("/api/health", headers={"Origin": origin})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), origin)

    def test_sale_reduces_stock_and_snapshots_cost_and_name(self):
        product_id = self.create_product()
        response = self.client.post(
            "/api/sales",
            json={
                "payment_method": "Cash",
                "items": [{"product_id": product_id, "quantity": 2}],
            },
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json["items"][0]["product_name"], "Rice")
        self.assertEqual(response.json["items"][0]["cost_price"], 20)
        self.assertEqual(response.json["total_amount"], 80)

        response = self.client.get("/api/products", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.json)
        products = response.json["products"]
        self.assertEqual(products[0]["quantity"], 2)
        self.assertEqual(products[0]["barcode"], "6161100000555")
        sale = self.client.get("/api/sales", headers=self.headers).json[0]
        self.assertTrue(sale["created_at"].endswith("Z"))
        self.assertEqual(sale["items"][0]["product_name"], "Rice")
        self.assertEqual(sale["items"][0]["cost_price"], 20)
        changed = self.client.put(
            f"/api/products/{product_id}",
            json={"buying": 35},
            headers=self.headers,
        )
        self.assertEqual(changed.status_code, 200)
        profit = self.client.get("/api/reports/profit", headers=self.headers).json
        self.assertEqual(float(profit["estimated_cost_of_goods_sold"]), 40)
        with self.app.app_context():
            movement = StockMovement.query.one()
            self.assertEqual(movement.movement_type, "sale")
            self.assertEqual(movement.quantity, -2)

    def test_overselling_does_not_change_stock_or_create_sale(self):
        product_id = self.create_product(quantity=1)
        response = self.client.post(
            "/api/sales",
            json={
                "payment_method": "Cash",
                "items": [{"product_id": product_id, "quantity": 2}],
            },
            headers=self.headers,
        )
        self.assertEqual(response.status_code, 400)
        products = self.client.get("/api/products", headers=self.headers).json["products"]
        self.assertEqual(products[0]["quantity"], 1)
        self.assertEqual(self.client.get("/api/sales", headers=self.headers).json, [])

    def test_expense_date_is_saved_and_can_be_updated(self):
        created = self.client.post(
            "/api/expenses",
            json={
                "expense_name": "Rent",
                "amount": 500,
                "category": "Rent",
                "payment_method": "Cash",
                "date": "2026-11-28",
            },
            headers=self.headers,
        )
        self.assertEqual(created.status_code, 201)
        expense_id = created.json["expense"]["id"]
        self.assertEqual(created.json["expense"]["date"], "2026-11-27T21:00:00Z")

        updated = self.client.patch(
            f"/api/expenses/{expense_id}",
            json={"amount": 600, "date": "2026-11-29"},
            headers=self.headers,
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json["expense"]["amount"], 600)
        self.assertEqual(updated.json["expense"]["date"], "2026-11-28T21:00:00Z")

    def test_expense_user_lookup_casts_jwt_identity_to_integer(self):
        with self.app.app_context():
            with patch(
                "app.routes.expenses.get_jwt_identity",
                return_value="1",
            ), patch(
                "app.routes.expenses.db.session.get",
                wraps=db.session.get,
            ) as user_lookup:
                user, business_id = get_user_business()

            user_lookup.assert_called_once_with(User, 1)
            self.assertEqual(business_id, user.business_id)

    def test_password_change_checks_current_password(self):
        rejected = self.client.post(
            "/api/profile/change-password",
            json={
                "current_password": "wrong-password",
                "new_password": "new-secure-pass",
            },
            headers=self.headers,
        )
        self.assertEqual(rejected.status_code, 400)

        changed = self.client.post(
            "/api/profile/change-password",
            json={
                "current_password": "secure-pass-123",
                "new_password": "new-secure-pass",
            },
            headers=self.headers,
        )
        self.assertEqual(changed.status_code, 200)
        login = self.client.post(
            "/api/login",
            json={"email": "owner@example.test", "password": "new-secure-pass"},
        )
        self.assertEqual(login.status_code, 200)

    def test_mpesa_disabled_returns_clear_error_without_creating_payment(self):
        with patch("app.routes.mpesa._configured", return_value=False):
            response = self.client.post(
                "/api/mpesa/stk-push",
                json={
                    "phone": "0712345678",
                    "items": [{"product_id": 1, "quantity": 1}],
                },
                headers=self.headers,
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("not configured", response.json["error"])
        with self.app.app_context():
            self.assertEqual(MpesaPayment.query.count(), 0)

    def test_mpesa_pending_then_verified_callback_records_sale_once(self):
        product_id = self.create_product()
        stk_reply = {
            "ResponseCode": "0",
            "CheckoutRequestID": "ws_CO_test_checkout",
            "MerchantRequestID": "test_merchant_request",
            "CustomerMessage": "Success. Request accepted for processing",
        }
        config = {
            "MPESA_ENV": "sandbox",
            "MPESA_CONSUMER_KEY": "test-consumer-key",
            "MPESA_CONSUMER_SECRET": "test-consumer-secret",
            "MPESA_SHORTCODE": "174379",
            "MPESA_PASSKEY": "test-passkey",
            "MPESA_CALLBACK_URL": "https://example.test/api/mpesa/callback",
            "MPESA_TRANSACTION_TYPE": "CustomerPayBillOnline",
        }

        with (
            patch.dict(os.environ, config),
            patch("app.routes.mpesa._configured", return_value=True),
            patch("app.routes.mpesa._token", return_value="test-access-token"),
            patch(
                "app.routes.mpesa._call",
                side_effect=[
                    (200, stk_reply),
                    (200, {"ResultCode": 4999, "ResultDesc": "Still processing"}),
                ],
            ) as daraja_call,
        ):
            pushed = self.client.post(
                "/api/mpesa/stk-push",
                json={
                    "phone": "0712345678",
                    "items": [{"product_id": product_id, "quantity": 2}],
                },
                headers=self.headers,
            )
            self.assertEqual(pushed.status_code, 200, pushed.json)
            self.assertEqual(pushed.json["checkout_request_id"], "ws_CO_test_checkout")

            request_body = daraja_call.call_args_list[0].args[2]
            self.assertEqual(request_body["Amount"], 80)
            self.assertEqual(request_body["PartyA"], "254712345678")
            self.assertEqual(request_body["CallBackURL"], config["MPESA_CALLBACK_URL"])

            pending = self.client.get(
                "/api/mpesa/status/ws_CO_test_checkout",
                headers=self.headers,
            )
            self.assertEqual(pending.status_code, 200, pending.json)
            self.assertEqual(pending.json["state"], "pending")
            self.assertEqual(self.client.get("/api/sales", headers=self.headers).json, [])

        callback_body = {
            "Body": {
                "stkCallback": {
                    "CheckoutRequestID": "ws_CO_test_checkout",
                    "MerchantRequestID": "test_merchant_request",
                    "ResultCode": 0,
                    "ResultDesc": "The service request is processed successfully",
                    "CallbackMetadata": {
                        "Item": [
                            {"Name": "Amount", "Value": 80},
                            {"Name": "MpesaReceiptNumber", "Value": "QAB12345"},
                            {"Name": "PhoneNumber", "Value": 254712345678},
                        ]
                    },
                }
            }
        }
        callback = self.client.post("/api/mpesa/callback", json=callback_body)
        self.assertEqual(callback.status_code, 200)

        status = self.client.get(
            "/api/mpesa/status/ws_CO_test_checkout",
            headers=self.headers,
        )
        self.assertEqual(status.json["state"], "paid")
        self.assertEqual(status.json["receipt"], "QAB12345")
        sales = self.client.get("/api/sales", headers=self.headers).json
        self.assertEqual(len(sales), 1)
        self.assertEqual(sales[0]["payment_method"], "M-Pesa")
        products = self.client.get("/api/products", headers=self.headers).json["products"]
        self.assertEqual(products[0]["quantity"], 2)

        self.client.post("/api/mpesa/callback", json=callback_body)
        self.assertEqual(len(self.client.get("/api/sales", headers=self.headers).json), 1)


if __name__ == "__main__":
    unittest.main()
