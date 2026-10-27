"""Settings for the test suite: no external services, an in-memory-friendly SQLite database."""
import os

os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("SERVICE_TOKEN", "test-service-token")
os.environ.setdefault("EMBEDDING_BACKEND", "fake")
os.environ.setdefault("ALLOWED_HOSTS", "testserver,localhost")
if os.environ.get("TEST_DB") != "postgres":
	os.environ.setdefault("DB_ENGINE", "sqlite")
	os.environ.setdefault("DB_NAME", ":memory:")

from converge.settings import *  # noqa: E402,F403

# Static files are not collected in tests.
MIDDLEWARE = [m for m in MIDDLEWARE if "whitenoise" not in m]  # noqa: F405
