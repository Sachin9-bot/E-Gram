"""Test settings."""
from .base import *  # noqa: F401, F403

DEBUG = False
SECRET_KEY = "test-only-ephemeral-secret-key-do-not-use-in-prod"
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
