from django.conf import settings
from django.db import models

class Car(models.Model):
    PURPOSE_CHOICES = [
        ("SALE", "Sale"),
        ("RENT", "Rent"),
        ("BOTH", "Both"),
    ]
    STATUS_CHOICES = [
        ("AVAILABLE", "Available"),
        ("RESERVED", "Reserved"),
        ("SOLD", "Sold"),
        ("MAINTENANCE", "Maintenance"),
    ]

    title = models.CharField(max_length=120)
    brand = models.CharField(max_length=60)
    model = models.CharField(max_length=60)
    year = models.PositiveIntegerField()
    price_sale = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    price_per_day = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    purpose = models.CharField(max_length=10, choices=PURPOSE_CHOICES, default="BOTH")
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default="AVAILABLE")
    created_at = models.DateTimeField(auto_now_add=True)
    image = models.ImageField(upload_to="cars/", blank=True, null=True)

    def __str__(self):
        return f"{self.title} ({self.brand} {self.model})"

class Profile(models.Model):
    ROLE_CHOICES = [
        ("CLIENT", "Client"),
        ("ADMIN", "Admin"),
    ]
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="CLIENT")

    def __str__(self):
        return f"{self.user.username} ({self.role})" 


class CarRequest(models.Model):
    TYPE_CHOICES = [
        ("BUY", "Buy"),
        ("RENT", "Rent"),
    ]
    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    car = models.ForeignKey("Car", on_delete=models.CASCADE)
    request_type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    start_date = models.DateField(null=True, blank=True)  # seulement pour RENT
    end_date = models.DateField(null=True, blank=True)    # seulement pour RENT
    note = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="PENDING")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} -> {self.car_id} ({self.request_type})"
