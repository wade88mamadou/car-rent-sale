"""
Tests unitaires et d'intégration — Car Rent & Sale
Couverture : Modèles, Sérialiseurs, Endpoints API REST
Framework : Django TestCase + DRF APITestCase
"""

from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
from rest_framework.authtoken.models import Token
from decimal import Decimal
import datetime

from .models import Car, Profile, CarRequest


# ═══════════════════════════════════════════════════════════════
# SECTION 1 — TESTS DES MODÈLES
# ═══════════════════════════════════════════════════════════════

class CarModelTest(TestCase):
    """Tests du modèle Car"""

    def setUp(self):
        self.car = Car.objects.create(
            title="Mercedes Classe C", brand="Mercedes", model="Classe C",
            year=2022, price_sale=Decimal("45000.00"), price_per_day=Decimal("120.00"),
            purpose="BOTH", status="AVAILABLE",
        )

    def test_car_creation(self):
        self.assertEqual(Car.objects.count(), 1)
        self.assertEqual(self.car.title, "Mercedes Classe C")

    def test_car_str_representation(self):
        self.assertEqual(str(self.car), "Mercedes Classe C (Mercedes Classe C)")

    def test_car_default_purpose(self):
        car = Car.objects.create(title="Test", brand="BMW", model="X5", year=2020)
        self.assertEqual(car.purpose, "BOTH")

    def test_car_default_status(self):
        car = Car.objects.create(title="Test", brand="BMW", model="X5", year=2020)
        self.assertEqual(car.status, "AVAILABLE")

    def test_car_nullable_prices(self):
        car = Car.objects.create(
            title="Test", brand="Audi", model="A3", year=2021,
            price_sale=None, price_per_day=None, purpose="RENT"
        )
        self.assertIsNone(car.price_sale)
        self.assertIsNone(car.price_per_day)

    def test_car_decimal_precision(self):
        self.assertEqual(self.car.price_sale, Decimal("45000.00"))
        self.assertEqual(self.car.price_per_day, Decimal("120.00"))


class ProfileModelTest(TestCase):
    """Tests du modèle Profile"""

    def setUp(self):
        self.user = User.objects.create_user(
            username="testuser", password="pass1234", email="test@example.com"
        )

    def test_profile_auto_created_on_user_creation(self):
        self.assertTrue(Profile.objects.filter(user=self.user).exists())

    def test_profile_default_role_is_client(self):
        self.assertEqual(self.user.profile.role, "CLIENT")

    def test_profile_str_representation(self):
        self.assertEqual(str(self.user.profile), "testuser (CLIENT)")

    def test_profile_admin_role(self):
        self.user.profile.role = "ADMIN"
        self.user.profile.save()
        self.assertEqual(self.user.profile.role, "ADMIN")

    def test_profile_cascade_delete(self):
        profile_id = self.user.profile.pk
        self.user.delete()
        self.assertFalse(Profile.objects.filter(pk=profile_id).exists())

    def test_profile_one_to_one_constraint(self):
        from django.db import IntegrityError
        with self.assertRaises(IntegrityError):
            Profile.objects.create(user=self.user, role="CLIENT")


class CarRequestModelTest(TestCase):
    """Tests du modèle CarRequest"""

    def setUp(self):
        self.user = User.objects.create_user(username="client1", password="pass1234")
        self.car = Car.objects.create(
            title="Renault Clio", brand="Renault", model="Clio",
            year=2021, price_per_day=Decimal("55.00"), purpose="RENT"
        )
        self.request = CarRequest.objects.create(
            user=self.user, car=self.car, request_type="RENT",
            start_date=datetime.date(2025, 8, 1), end_date=datetime.date(2025, 8, 7),
        )

    def test_carrequest_creation(self):
        self.assertEqual(CarRequest.objects.count(), 1)

    def test_carrequest_default_status_pending(self):
        self.assertEqual(self.request.status, "PENDING")

    def test_carrequest_str_representation(self):
        expected = f"client1 -> {self.car.pk} (RENT)"
        self.assertEqual(str(self.request), expected)

    def test_carrequest_cascade_delete_user(self):
        req_id = self.request.pk
        self.user.delete()
        self.assertFalse(CarRequest.objects.filter(pk=req_id).exists())

    def test_carrequest_cascade_delete_car(self):
        req_id = self.request.pk
        self.car.delete()
        self.assertFalse(CarRequest.objects.filter(pk=req_id).exists())


# ═══════════════════════════════════════════════════════════════
# SECTION 2 — TESTS AUTHENTIFICATION
# ═══════════════════════════════════════════════════════════════

class AuthAPITest(APITestCase):
    """Tests des endpoints d'authentification"""

    def test_register_creates_user_and_returns_token(self):
        data = {"username": "newuser", "email": "new@example.com", "password": "secret123"}
        res = self.client.post("/api/auth/register/", data, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("token", res.data)
        self.assertEqual(res.data["role"], "CLIENT")

    def test_register_auto_creates_profile(self):
        data = {"username": "newuser2", "password": "secret123"}
        self.client.post("/api/auth/register/", data, format="json")
        user = User.objects.get(username="newuser2")
        self.assertTrue(hasattr(user, "profile"))
        self.assertEqual(user.profile.role, "CLIENT")

    def test_register_password_too_short_rejected(self):
        data = {"username": "user", "password": "123"}
        res = self.client.post("/api/auth/register/", data, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_duplicate_username_rejected(self):
        User.objects.create_user(username="existing", password="pass1234")
        data = {"username": "existing", "password": "newpass123"}
        res = self.client.post("/api/auth/register/", data, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_valid_credentials(self):
        User.objects.create_user(username="logintest", password="goodpass123")
        res = self.client.post("/api/auth/login/", {"username": "logintest", "password": "goodpass123"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("token", res.data)

    def test_login_invalid_credentials(self):
        User.objects.create_user(username="logintest2", password="goodpass123")
        res = self.client.post("/api/auth/login/", {"username": "logintest2", "password": "wrong"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_me_authenticated(self):
        user = User.objects.create_user(username="meuser", password="pass1234")
        token, _ = Token.objects.get_or_create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        res = self.client.get("/api/auth/me/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["username"], "meuser")

    def test_me_unauthenticated_rejected(self):
        res = self.client.get("/api/auth/me/")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_ping_endpoint(self):
        res = self.client.get("/api/ping/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["status"], "ok")


# ═══════════════════════════════════════════════════════════════
# SECTION 3 — TESTS API VOITURES
# ═══════════════════════════════════════════════════════════════

class CarAPITest(APITestCase):
    """Tests des endpoints CRUD pour les voitures"""

    def setUp(self):
        self.client_user = User.objects.create_user(username="client", password="pass1234")
        self.client_token, _ = Token.objects.get_or_create(user=self.client_user)
        self.admin_user = User.objects.create_superuser(username="admin", password="admin1234")
        self.admin_token, _ = Token.objects.get_or_create(user=self.admin_user)
        self.car = Car.objects.create(
            title="BMW Série 3", brand="BMW", model="Série 3",
            year=2023, price_sale=Decimal("52000.00"), price_per_day=Decimal("150.00"),
            purpose="BOTH", status="AVAILABLE",
        )

    def test_list_cars_public_no_auth(self):
        res = self.client.get("/api/cars/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

    def test_retrieve_car_public_no_auth(self):
        res = self.client.get(f"/api/cars/{self.car.pk}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["title"], "BMW Série 3")

    def test_retrieve_nonexistent_car_returns_404(self):
        res = self.client.get("/api/cars/99999/")
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_create_car_as_admin(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        data = {"title": "Audi A4", "brand": "Audi", "model": "A4", "year": 2022, "purpose": "SALE", "status": "AVAILABLE"}
        res = self.client.post("/api/cars/", data, format="multipart")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Car.objects.count(), 2)

    def test_create_car_as_client_forbidden(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.post("/api/cars/", {"title": "Hack", "brand": "X", "model": "Y", "year": 2020}, format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_car_unauthenticated_forbidden(self):
        res = self.client.post("/api/cars/", {"title": "Hack", "brand": "X", "model": "Y", "year": 2020}, format="json")
        self.assertIn(res.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_update_car_as_admin(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        res = self.client.patch(f"/api/cars/{self.car.pk}/", {"status": "RESERVED"}, format="multipart")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.car.refresh_from_db()
        self.assertEqual(self.car.status, "RESERVED")

    def test_update_car_as_client_forbidden(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.patch(f"/api/cars/{self.car.pk}/", {"status": "SOLD"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_car_as_admin(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        res = self.client.delete(f"/api/cars/{self.car.pk}/")
        self.assertEqual(res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Car.objects.count(), 0)

    def test_delete_car_as_client_forbidden(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.delete(f"/api/cars/{self.car.pk}/")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)


# ═══════════════════════════════════════════════════════════════
# SECTION 4 — TESTS API DEMANDES
# ═══════════════════════════════════════════════════════════════

class CarRequestAPITest(APITestCase):
    """Tests des endpoints pour les demandes de location/achat"""

    def setUp(self):
        self.client_user = User.objects.create_user(username="client1", password="pass1234")
        self.client_token, _ = Token.objects.get_or_create(user=self.client_user)
        self.other_user = User.objects.create_user(username="client2", password="pass1234")
        self.other_token, _ = Token.objects.get_or_create(user=self.other_user)
        self.admin_user = User.objects.create_superuser(username="superadmin", password="admin1234")
        self.admin_token, _ = Token.objects.get_or_create(user=self.admin_user)
        self.car = Car.objects.create(
            title="Peugeot 308", brand="Peugeot", model="308",
            year=2022, price_per_day=Decimal("65.00"), purpose="RENT", status="AVAILABLE"
        )

    def test_client_can_create_rent_request(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        data = {"car": self.car.pk, "request_type": "RENT", "start_date": "2025-09-01", "end_date": "2025-09-07"}
        res = self.client.post("/api/requests/", data, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["status"], "PENDING")

    def test_client_can_create_buy_request(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.post("/api/requests/", {"car": self.car.pk, "request_type": "BUY"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

    def test_rent_request_requires_dates(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.post("/api/requests/", {"car": self.car.pk, "request_type": "RENT"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_rent_end_before_start_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        data = {"car": self.car.pk, "request_type": "RENT", "start_date": "2025-09-10", "end_date": "2025-09-05"}
        res = self.client.post("/api/requests/", data, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_buy_with_dates_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        data = {"car": self.car.pk, "request_type": "BUY", "start_date": "2025-09-01", "end_date": "2025-09-05"}
        res = self.client.post("/api/requests/", data, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_unauthenticated_cannot_create_request(self):
        res = self.client.post("/api/requests/", {"car": self.car.pk, "request_type": "BUY"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_admin_cannot_create_request(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        res = self.client.post("/api/requests/", {"car": self.car.pk, "request_type": "BUY"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_client_sees_only_own_requests(self):
        CarRequest.objects.create(user=self.client_user, car=self.car, request_type="BUY")
        CarRequest.objects.create(user=self.other_user, car=self.car, request_type="BUY")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.get("/api/requests/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

    def test_admin_sees_all_requests(self):
        CarRequest.objects.create(user=self.client_user, car=self.car, request_type="BUY")
        CarRequest.objects.create(user=self.other_user, car=self.car, request_type="BUY")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        res = self.client.get("/api/requests/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 2)

    def test_admin_can_approve_request(self):
        req = CarRequest.objects.create(user=self.client_user, car=self.car, request_type="BUY")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        res = self.client.patch(f"/api/requests/{req.pk}/", {"status": "APPROVED"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        req.refresh_from_db()
        self.assertEqual(req.status, "APPROVED")

    def test_admin_can_reject_request(self):
        req = CarRequest.objects.create(user=self.client_user, car=self.car, request_type="BUY")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.admin_token.key}")
        res = self.client.patch(f"/api/requests/{req.pk}/", {"status": "REJECTED"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        req.refresh_from_db()
        self.assertEqual(req.status, "REJECTED")

    def test_client_cannot_change_status(self):
        req = CarRequest.objects.create(user=self.client_user, car=self.car, request_type="BUY")
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.patch(f"/api/requests/{req.pk}/", {"status": "APPROVED"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_request_user_auto_set(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.client_token.key}")
        res = self.client.post("/api/requests/", {"car": self.car.pk, "request_type": "BUY"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        req = CarRequest.objects.get(pk=res.data["id"])
        self.assertEqual(req.user, self.client_user)