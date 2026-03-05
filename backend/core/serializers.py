from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Car, CarRequest, Profile


class CarSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Car
        fields = "__all__"  # inclut image + le reste

    def get_image_url(self, obj):
        request = self.context.get("request")
        if not obj.image:
            return None
        url = obj.image.url
        return request.build_absolute_uri(url) if request else url



class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ("username", "email", "password")

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"],
        )
        return user


class MeSerializer(serializers.Serializer):
    username = serializers.CharField()
    email = serializers.CharField()
    role = serializers.CharField()


class CarRequestSerializer(serializers.ModelSerializer):
    car_title = serializers.CharField(source="car.title", read_only=True)

    class Meta:
        model = CarRequest
        fields = (
            "id",
            "car",
            "car_title",
            "request_type",
            "start_date",
            "end_date",
            "note",
            "status",
            "created_at",
        )
        # created_at toujours non modifiable
        read_only_fields = ("created_at",)

    def validate(self, attrs):
        """
        Règles:
        - RENT: start_date & end_date obligatoires, end_date >= start_date
        - BUY: dates doivent être vides (optionnel: on peut tolérer vide)
        - Création: un client ne doit pas pouvoir fixer status
        """
        request = self.context.get("request")
        is_create = request and request.method == "POST"

        rt = attrs.get("request_type", getattr(self.instance, "request_type", None))
        sd = attrs.get("start_date", getattr(self.instance, "start_date", None))
        ed = attrs.get("end_date", getattr(self.instance, "end_date", None))

        if rt == "RENT":
            if not sd or not ed:
                raise serializers.ValidationError(
                    "start_date et end_date sont obligatoires pour une location."
                )
            if ed < sd:
                raise serializers.ValidationError("end_date doit être >= start_date.")
        elif rt == "BUY":
            # Optionnel: forcer les dates à null en achat
            # Si tu préfères juste ignorer, enlève ce bloc.
            if sd or ed:
                raise serializers.ValidationError(
                    "start_date/end_date doivent être vides pour un achat."
                )

        # Empêcher un client de mettre status à la création (POST)
        if is_create and "status" in attrs:
            attrs.pop("status", None)

        return attrs
