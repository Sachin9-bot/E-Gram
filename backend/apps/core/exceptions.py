"""Centralized API exception handling avoiding secret/stack-trace leakage."""
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Wrap DRF error responses in a consistent JSON error envelope."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    detail = response.data
    code = getattr(exc, "default_code", "error")
    if isinstance(detail, dict) and "detail" in detail:
        message = str(detail["detail"])
        details = {k: v for k, v in detail.items() if k != "detail"}
    elif isinstance(detail, list):
        message = "Validation error."
        details = detail
    else:
        message = "Request failed."
        details = detail

    response.data = {
        "error": {
            "code": str(code),
            "message": message,
            "details": details or None,
        }
    }
    return response
