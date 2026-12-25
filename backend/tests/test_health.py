from unittest.mock import patch

from django.test import SimpleTestCase
from django.urls import resolve
from django.conf import settings
from rest_framework.test import APIRequestFactory

from common.views import health


class HealthTests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

    @patch("common.views.check_database", return_value={"status": "ok"})
    def test_health_reports_application_and_database(self, check_database):
        response = health(self.factory.get("/api/v1/health/"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["success"], True)
        self.assertEqual(response.data["data"]["application"]["status"], "ok")
        self.assertEqual(response.data["data"]["database"]["status"], "ok")

    @patch("common.views.check_database", return_value={"status": "unavailable"})
    def test_health_degrades_without_database_details(self, check_database):
        response = health(self.factory.get("/api/v1/health/"))

        self.assertEqual(response.status_code, 200)
        body = response.data
        self.assertEqual(body["data"]["status"], "degraded")
        self.assertEqual(body["data"]["database"]["status"], "unavailable")
        self.assertNotIn("database unavailable", str(response.data))

    def test_health_uses_api_contract_envelope(self):
        with patch("common.views.check_database", return_value={"status": "unavailable"}):
            response = health(self.factory.get("/api/v1/health/"))

        self.assertEqual(set(response.data), {"success", "data", "meta"})

    def test_health_route_is_registered(self):
        self.assertEqual(resolve("/api/v1/health/").url_name, "health")

    def test_missing_database_configuration_does_not_break_startup(self):
        self.assertIn("default", settings.DATABASES)
        self.assertEqual(settings.DATABASES["default"]["ENGINE"], "django.db.backends.oracle")

    def test_settings_are_split_by_environment(self):
        from config.settings import development, production

        self.assertTrue(development.DEBUG)
        self.assertFalse(production.DEBUG)

