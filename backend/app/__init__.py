import os
from datetime import timedelta

from flask import Flask, jsonify
from flask_cors import CORS

from app.extensions import db, migrate, jwt


def create_app(config=None):
    app = Flask(__name__)

    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=8)
    app.config["JWT_DECODE_LEEWAY"] = timedelta(seconds=5)

    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL",
        "sqlite:///dukas_mart.db"
    )

    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config.update(config or {})

    missing_secrets = [
        key for key in ("SECRET_KEY", "JWT_SECRET_KEY")
        if not app.config.get(key) or app.config[key].startswith("replace-with-")
    ]
    if missing_secrets:
        raise RuntimeError(
            "Configure non-placeholder values for "
            + ", ".join(missing_secrets)
            + " before starting the API"
        )

    db.init_app(app)
    from app import models
    migrate.init_app(app, db)
    jwt.init_app(app)

    from app.routes.auth import auth
    app.register_blueprint(auth)
    from app.routes.products import products
    app.register_blueprint(products)
    from app.routes.categories import categories
    app.register_blueprint(categories)
    from app.routes.suppliers import suppliers
    app.register_blueprint(suppliers)
    from app.routes.sales import sales
    app.register_blueprint(sales)
    from app.routes.expenses import expenses
    app.register_blueprint(expenses)
    from app.routes.dashboard import dashboard
    app.register_blueprint(dashboard)
    from app.routes.reports import reports
    app.register_blueprint(reports)
    from app.routes.mpesa import mpesa
    app.register_blueprint(mpesa)

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",
                    "http://localhost:5174",
                    "http://127.0.0.1:5173",
                    "http://127.0.0.1:5174",
                    "https://peshky38-sketch.github.io"
                ]
            }
        }
    )

    @app.route("/api/health")
    def health():
        return jsonify({
            "status": "success",
            "message": "DukaSmart API is running"
        }), 200

    return app