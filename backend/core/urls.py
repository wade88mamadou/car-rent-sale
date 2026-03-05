from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import ping
from .api import CarViewSet, CarRequestViewSet
from .views_auth import register, login, me

router = DefaultRouter()
router.register(r"cars", CarViewSet, basename="cars")
router.register(r"requests", CarRequestViewSet, basename="requests")

urlpatterns = [
    path("ping/", ping),

    path("auth/register/", register),
    path("auth/login/", login),
    path("auth/me/", me),

    path("", include(router.urls)),
]
