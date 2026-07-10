from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import (
    SiteGSM,
    Equipement,
    Rectif,
    Notification,
    ConversationGroup,

    Message,
    ActivityLog,
    CustomUser,
)
User = get_user_model()


class SiteGSMSerializer(serializers.ModelSerializer):
    created_by = serializers.StringRelatedField(read_only=True)
    location_geojson = serializers.SerializerMethodField(read_only=True)
    created_by_name = serializers.SerializerMethodField(read_only=True)
    criticite_score = serializers.SerializerMethodField(read_only=True)
    statut_global = serializers.SerializerMethodField(read_only=True)
    equipements_count = serializers.SerializerMethodField(read_only=True)
    structures_count = serializers.SerializerMethodField(read_only=True)
    rectifs_count = serializers.SerializerMethodField(read_only=True)
    anomalies_count = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = SiteGSM
        fields = "__all__"
        read_only_fields = ["date_creation", "date_modification", "created_by"]

    def get_location_geojson(self, obj):
        if obj.location:
            return {"type": "Point", "coordinates": [obj.location.x, obj.location.y]}
        return None

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.nom_complet or obj.created_by.email
        return None

    def get_equipements_count(self, obj):
        return obj.equipements.count()

    def get_structures_count(self, obj):
        if getattr(obj, "existence_structure_support_aerien", False):
            return 1
        return 0
    def get_rectifs_count(self, obj):

        return Rectif.objects.filter(site=obj).count()

    def get_anomalies_count(self, obj):
        return obj.equipements.filter(etat="DEFECTUEUX").count()

    def get_criticite_score(self, obj):
        defectueux = obj.equipements.filter(etat="DEFECTUEUX").count()
        rectifs_ouvertes = Rectif.objects.filter(
            site=obj,
            statut__in=["A_FAIRE", "EN_COURS"],
        ).count()

        score = defectueux * 20 + rectifs_ouvertes * 15

        if getattr(obj, "zone_defense", False):
            score += 25

        if getattr(obj, "niveau_criticite", "") == "MILITAIRE":
            score += 35
        elif getattr(obj, "niveau_criticite", "") == "CRITIQUE":
            score += 25
        elif getattr(obj, "niveau_criticite", "") == "SENSIBLE":
            score += 15

        if getattr(obj, "statut_operationnel", "") in ["HORS_LIGNE", "PANNE"]:
            score += 30
        elif getattr(obj, "statut_operationnel", "") == "MAINTENANCE":
            score += 15

        return min(score, 100)

    def get_statut_global(self, obj):
        score = self.get_criticite_score(obj)

        if score >= 70:
            return "CRITICAL"
        if score >= 40:
            return "WARNING"
        return "OK"


class EquipementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Equipement
        fields = "__all__"

    def validate(self, attrs):
        instance = self.instance

        type_equipement = attrs.get("type_equipement") or (
            instance.type_equipement if instance else ""
        )
        bande_rru = attrs.get("bande_rru") or (
            instance.bande_rru if instance else ""
        )

        if type_equipement not in ["RRU", "COMBINER", "TMA"] and bande_rru:
            raise serializers.ValidationError(
                {
                    "bande_rru": "La bande ne doit être renseignée que pour RRU / Combiner / TMA."
                }
            )

        return attrs

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = "__all__"


class ConversationGroupSerializer(serializers.ModelSerializer):
    membres_names = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = ConversationGroup
        fields = [
            "id",
            "nom",
            "membres",
            "membres_names",
            "created_by",
            "created_at",
        ]
        read_only_fields = ["created_by", "created_at"]

    def get_membres_names(self, obj):
        return [
            user.nom_complet or user.email
            for user in obj.membres.all()
        ]


class RectifSerializer(serializers.ModelSerializer):
    assignee_name = serializers.SerializerMethodField(read_only=True)
    created_by_name = serializers.SerializerMethodField(read_only=True)
    site_name = serializers.SerializerMethodField(read_only=True)
    site_code = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Rectif
        fields = "__all__"
        read_only_fields = [
            "created_by",
            "date_affectation",
            "assignee_name",
            "created_by_name",
            "site_name",
            "site_code",
        ]

    def get_assignee_name(self, obj):
        if obj.assignee:
            return obj.assignee.nom_complet or obj.assignee.email
        return None

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.nom_complet or obj.created_by.email
        return None

    def get_site_name(self, obj):
        if obj.site:
            return obj.site.nom_site
        return None

    def get_site_code(self, obj):
        if obj.site:
            return obj.site.code
        return None


class UserMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ["id", "email", "nom_complet", "role"]


class MessageSerializer(serializers.ModelSerializer):
    expediteur_name = serializers.SerializerMethodField(read_only=True)
    destinataire_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Message
        fields = [
            "id",
            "expediteur",
            "destinataire",
            "groupe",
            "expediteur_name",
            "destinataire_name",
            "contenu",
            "site",
            "rectif",
            "lu",
            "created_at",
        ]
        read_only_fields = [
            "expediteur",
            "created_at",
            "lu",
            "expediteur_name",
            "destinataire_name",
        ]

    def get_expediteur_name(self, obj):
        if obj.expediteur:
            return obj.expediteur.nom_complet or obj.expediteur.email
        return None

    def get_destinataire_name(self, obj):
        if obj.destinataire:
            return obj.destinataire.nom_complet or obj.destinataire.email
        return None


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = [
            "id",
            "nom_complet",
            "email",
            "role",
            "password",
            "password_confirm",
        ]

    def validate_email(self, value):
        value = value.lower().strip()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Cet email existe déjà.")

        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "Les mots de passe ne correspondent pas."}
            )

        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")

        user = User(**validated_data)
        user.email = user.email.lower().strip()
        user.set_password(password)
        user.save()

        return user


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = "email"

    def validate(self, attrs):
        email = attrs.get("email", "").lower().strip()
        password = attrs.get("password", "")

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                {"detail": "Email ou mot de passe incorrect."}
            )

        if not user.check_password(password):
            raise serializers.ValidationError(
                {"detail": "Email ou mot de passe incorrect."}
            )

        if not user.is_active:
            raise serializers.ValidationError({"detail": "Ce compte est désactivé."})

        refresh = self.get_token(user)

        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": {
                "id": user.id,
                "email": user.email,
                "nom_complet": user.nom_complet,
                "role": user.role,
            },
        }

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        token["role"] = user.role
        return token


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.lower().strip()


class ActivityLogSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = ActivityLog
        fields = [
            "id",
            "action",
            "model",
            "object_id",
            "description",
            "severity",
            "timestamp",
            "user_name",
        ]

    def get_user_name(self, obj):
        if obj.user:
            return obj.user.nom_complet or obj.user.email
        return "Système"


class TechnicienLiveSerializer(serializers.ModelSerializer):
    is_online = serializers.SerializerMethodField(read_only=True)
    offline_since_seconds = serializers.SerializerMethodField(read_only=True)
    sites_count = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = CustomUser
        fields = [
            "id",
            "email",
            "nom_complet",
            "role",
            "last_seen",
            "last_latitude",
            "last_longitude",
            "is_online",
            "offline_since_seconds",
            "sites_count",
        ]

    def get_is_online(self, obj):
        return bool(
            obj.last_seen and obj.last_seen >= timezone.now() - timedelta(minutes=1)
        )

    def get_offline_since_seconds(self, obj):
        if not obj.last_seen:
            return None

        return int((timezone.now() - obj.last_seen).total_seconds())

    def get_sites_count(self, obj):
        return SiteGSM.objects.filter(created_by=obj).count()