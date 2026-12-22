"""
WSGI entry point for production (Render / gunicorn).

Start command:
    gunicorn wsgi:app --workers 2 --threads 2 --timeout 120 --bind 0.0.0.0:$PORT
"""
import os
import sys
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
log = logging.getLogger("wsgi")

from app import create_app, db
from app.schema import upgrade_screening_schema

app = create_app()


def _auto_seed():
    """Seed demo data if not present. Fully idempotent."""
    try:
        from app.models import User
        if User.query.filter_by(email="demo_candidate@resumeiq.demo").first():
            log.info("Demo data already present — skipping seed.")
            return
        log.info("Demo data not found — running seed script...")
        from seed_demo import seed
        seed(app=app)
        log.info("Seed completed successfully.")
    except Exception as exc:
        log.exception("Auto-seed failed (app will still start): %s", exc)


with app.app_context():
    db_url = app.config.get("SQLALCHEMY_DATABASE_URI", "")
    if "postgresql" in db_url or "postgres" in db_url:
        log.info("Database: PostgreSQL (persistent) ✓")
    elif "sqlite" in db_url:
        log.warning("Database: SQLite (ephemeral). Set DATABASE_URL to a PostgreSQL URI for persistence.")
    else:
        log.info("Database: %s", db_url.split("://")[0])

    db.create_all()
    upgrade_screening_schema()
    log.info("DB tables verified.")
    _auto_seed()
