from django.test import SimpleTestCase


class HealthTests(SimpleTestCase):
    def test_health(self):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})


class ApiDocsTests(SimpleTestCase):
    # The test runner turns DEBUG off, as in production.
    def test_docs_are_off_without_debug(self):
        for url in ("/api/docs", "/api/openapi.json"):
            with self.subTest(url=url):
                response = self.client.get(url)

                self.assertEqual(response.status_code, 404)
