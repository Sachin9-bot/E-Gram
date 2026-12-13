"""Production Django settings for Vercel and hosted PostgreSQL deployments."""
import importlib.util
import os
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from .base import *  # noqa: F401, F403
from .base import MIDDLEWARE as BASE_MIDDLEWARE
from .base import _split_env_list


def _vercel_deployment_hosts() -> list[str]:
    hosts: list[str] = []
    for env_name in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
        raw = os.environ.get(env_name, "").strip()
        if not raw:
            continue
        parsed = urlparse(raw if "://" in raw else f"https://{raw}")
        if parsed.hostname and parsed.hostname not in hosts:
            hosts.append(parsed.hostname)
    return hosts


def _database_from_url(raw_url: str) -> dict[str, object]:
    parsed = urlparse(raw_url)
    query = parse_qs(parsed.query)
    host = parsed.hostname or "127.0.0.1"
    options: dict[str, str] = {}
    if "sslmode" in query and query["sslmode"]:
        options["sslmode"] = query["sslmode"][0]
    elif host not in ("127.0.0.1", "localhost"):
        options["sslmode"] = "require"

    return {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": unquote(parsed.path.lstrip("/")),
        "USER": unquote(parsed.username or ""),
        "PASSWORD": unquote(parsed.password or ""),
        "HOST": host,
        "PORT": str(parsed.port or 5432),
        "CONN_MAX_AGE": int(os.environ.get("DB_CONN_MAX_AGE", "0")),
        "CONN_HEALTH_CHECKS": True,
        "OPTIONS": options,
    }


DEBUG = os.environ.get("DJANGO_DEBUG", "False").lower() == "true"

_vercel_hosts = _vercel_deployment_hosts()
_explicit_hosts = _split_env_list("DJANGO_ALLOWED_HOSTS", "")
if _explicit_hosts:
    ALLOWED_HOSTS = list(dict.fromkeys([*_explicit_hosts, *_vercel_hosts]))
elif os.environ.get("VERCEL"):
    ALLOWED_HOSTS = list(dict.fromkeys([".vercel.app", "localhost", "127.0.0.1", *_vercel_hosts]))
else:
    ALLOWED_HOSTS = ["localhost", "127.0.0.1"]

_vercel_origins = [f"https://{host}" for host in _vercel_hosts]
CORS_ALLOWED_ORIGINS = list(
    dict.fromkeys([*_split_env_list("CORS_ALLOWED_ORIGINS", ""), *_vercel_origins])
)
CSRF_TRUSTED_ORIGINS = list(
    dict.fromkeys([*_split_env_list("CSRF_TRUSTED_ORIGINS", ""), *_vercel_origins])
)

_database_url = os.environ.get("DATABASE_URL") or os.environ.get("POSTGRES_URL")
if _database_url:
    DATABASES = {"default": _database_from_url(_database_url)}

MIDDLEWARE = list(BASE_MIDDLEWARE)
if importlib.util.find_spec("whitenoise") is not None:
    _sec_idx = MIDDLEWARE.index("django.middleware.security.SecurityMiddleware")
    if "whitenoise.middleware.WhiteNoiseMiddleware" not in MIDDLEWARE:
        MIDDLEWARE.insert(_sec_idx + 1, "whitenoise.middleware.WhiteNoiseMiddleware")
    STORAGES = {
        "default": {
            "BACKEND": "django.core.files.storage.FileSystemStorage",
        },
        "staticfiles": {
            "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
        },
    }
    WHITENOISE_USE_FINDERS = True

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SESSION_COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "True").lower() == "true"
CSRF_COOKIE_SECURE = os.environ.get("CSRF_COOKIE_SECURE", "True").lower() == "true"
SECURE_SSL_REDIRECT = os.environ.get("SECURE_SSL_REDIRECT", "False").lower() == "true"

if os.environ.get("VERCEL") and not Path(os.environ.get("PRIVATE_STORAGE_ROOT", "")).is_absolute():
    PRIVATE_STORAGE_ROOT = Path("/tmp/private_storage")

DEMO_MODE_ENABLED = os.environ.get("DEMO_MODE_ENABLED", "False").lower() == "true"
