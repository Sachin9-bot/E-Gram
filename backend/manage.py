#!/usr/bin/env python
"""Django's command-line utility for administrative tasks ."""
import os
import sys


def main() -> None:
    """Run administrative tasks."""
    default_settings = "config.settings.production" if os.environ.get("VERCEL") else "config.settings.local"
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", default_settings)
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Ensure your virtual environment is activated "
            "and dependencies are installed."
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
