# core/api.py
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import MultiPartParser, FormParser

from .models import Car, CarRequest
from .serializers import CarSerializer, CarRequestSerializer


class CarViewSet(viewsets.ModelViewSet):
    """
    - Public: list/retrieve
    - Admin: create/update/delete
    - Support upload image (multipart/form-data)
    """
    queryset = Car.objects.all().order_by("-created_at")
    serializer_class = CarSerializer
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAdminUser()]


class CarRequestViewSet(viewsets.ModelViewSet):
    queryset = CarRequest.objects.all().order_by("-created_at")
    serializer_class = CarRequestSerializer

    def get_permissions(self):
        # admin only for changing status or deleting
        if self.action in ["update", "partial_update", "destroy"]:
            return [IsAdminUser()]
        # client must be authenticated
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        is_admin = (
            user.is_staff
            or user.is_superuser
            or (getattr(user, "profile", None) and user.profile.role == "ADMIN")
        )
        if is_admin:
            return CarRequest.objects.all().order_by("-created_at")
        return CarRequest.objects.filter(user=user).order_by("-created_at")

    def perform_create(self, serializer):
        user = self.request.user
        is_admin = (
            user.is_staff
            or user.is_superuser
            or (getattr(user, "profile", None) and user.profile.role == "ADMIN")
        )
        if is_admin:
            raise PermissionDenied("Un admin ne peut pas créer une demande.")
        serializer.save(user=user)
