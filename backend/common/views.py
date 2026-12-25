from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    database = check_database()

    overall = "ok" if database["status"] == "ok" else "degraded"
    return Response(
        {
            "success": True,
            "data": {
                "application": {"status": "ok"},
                "database": database,
                "status": overall,
            },
            "meta": {},
        }
    )


def check_database() -> dict[str, str]:
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM dual")
            cursor.fetchone()
        return {"status": "ok"}
    except Exception:
        # Do not leak DSNs, usernames, Oracle errors or infrastructure details.
        return {"status": "unavailable"}
