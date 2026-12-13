"""WSGI config for E Gram backend."""
import os
from django.core.wsgi import get_wsgi_application

_default_settings = "config.settings.production" if os.environ.get("VERCEL") else "config.settings.local"
os.environ.setdefault("DJANGO_SETTINGS_MODULE", _default_settings)
application = get_wsgi_application()
