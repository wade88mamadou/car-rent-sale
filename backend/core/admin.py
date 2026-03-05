from django.contrib import admin
from .models import Car

@admin.register(Car)
class CarAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "brand", "model", "year", "purpose", "status", "price_sale", "price_per_day", "created_at")
    list_filter = ("purpose", "status", "brand", "year")
    search_fields = ("title", "brand", "model")
