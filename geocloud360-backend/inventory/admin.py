from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.gis.admin import GISModelAdmin
from django.contrib.gis.forms.widgets import OSMWidget

from .forms import SiteGSMAdminForm
from .models import (
    SiteGSM,
    Equipement,
    Rectif,
    Message,
    ActivityLog,
    CustomUser,
)


@admin.register(SiteGSM)
class SiteGSMAdmin(GISModelAdmin):
    form = SiteGSMAdminForm

    list_display = (
        "nom_site",
        "form_duration_display",
        "code",
        "technologie",
        "type_installation",
        "gouvernorat",
        "statut_operationnel",
        "niveau_criticite",
        "zone_defense",
        "created_by",
        "date_creation",
    )
    list_filter = (
        "technologie",
        "type_installation",
        "gouvernorat",
        "type_zone",
        "statut_operationnel",
        "niveau_criticite",
        "zone_defense",
        "created_by",
    )
    search_fields = ("nom_site", "code", "adresse")
    readonly_fields = ("date_creation", "date_modification")

    gis_widget = OSMWidget
    gis_widget_kwargs = {
        "attrs": {
            "default_lon": 10.1658,
            "default_lat": 36.8065,
            "default_zoom": 11,
        },
    }

    class Media:
        js = ("admin/js/sitegsm_dependencies.js",)

    def save_model(self, request, obj, form, change):
        if not change and not obj.created_by:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)
    def form_duration_display(self, obj):
        seconds = obj.form_duration_seconds
        if seconds is None:
            return "-"
        minutes = seconds // 60
        sec = seconds % 60
        return f"{minutes} min {sec} s"

    form_duration_display.short_description = "Temps remplissage"

@admin.register(Equipement)
class EquipementAdmin(admin.ModelAdmin):
    list_display = (
        "type_equipement",
        "site",
        "etat",
        "indoor_outdoor",
        "marque",
        "numero_serie",
    )
    list_filter = (
        "type_equipement",
        "etat",
        "indoor_outdoor",
        "marque",
        "site__code",
    )
    search_fields = (
        "type_equipement",
        "numero_serie",
        "modele",
        "site__code",
        "site__nom_site",
    )





@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    model = CustomUser

    list_display = (
        "email",
        "nom_complet",
        "role",
        "is_staff",
        "is_active",
        "date_creation",
    )
    list_filter = ("role", "is_active", "is_staff", "is_superuser")
    search_fields = ("email", "nom_complet")
    readonly_fields = ("date_creation", "last_login", "date_joined")
    ordering = ("email",)

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Informations personnelles", {"fields": ("nom_complet", "role")}),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Dates importantes", {"fields": ("last_login", "date_joined", "date_creation")}),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "nom_complet",
                    "role",
                    "password1",
                    "password2",
                    "is_active",
                    "is_staff",
                ),
            },
        ),
    )

    filter_horizontal = ("groups", "user_permissions")


@admin.register(Rectif)
class RectifAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "titre",
        "site",
        "equipement",
        "type_rectif",
        "statut",
        "priorite",
        "assignee",
        "created_by",
        "date_affectation",
        "date_prevue",
        "date_cloture",
    )
    list_filter = (
        "statut",
        "priorite",
        "type_rectif",
        "date_affectation",
        "date_prevue",
        "date_cloture",
    )
    search_fields = (
        "titre",
        "description",
        "site__code",
        "site__nom_site",
        "equipement__type_equipement",
        "assignee__email",
        "assignee__nom_complet",
        "created_by__email",
        "created_by__nom_complet",
    )
    readonly_fields = ("date_affectation",)


@admin.register(ActivityLog)
class ActivityLogAdmin(admin.ModelAdmin):
    list_display = (
        "timestamp",
        "user",
        "action",
        "model",
        "object_id",
        "severity",
        "completion_rate",
        "duration_seconds",
        "ip_address",
    )

    list_filter = (
        "action",
        "model",
        "severity",
        "timestamp",
        "user",
    )

    search_fields = (
        "user__email",
        "user__nom_complet",
        "object_id",
        "ip_address",
        "description",
        "model",
    )

    readonly_fields = (
        "timestamp",
        "user",
        "action",
        "model",
        "object_id",
        "description",
        "severity",
        "content_type",
        "content_object",
        "ip_address",
        "user_agent",
        "before",
        "after",
        "changed_fields",
        "filled_fields_count",
        "total_fields_count",
        "completion_rate",
        "duration_seconds",
    )

    fieldsets = (
        ("Informations générales", {
            "fields": (
                "timestamp",
                "user",
                "action",
                "model",
                "object_id",
                "description",
                "severity",
            )
        }),
        ("Objet concerné", {
            "fields": (
                "content_type",
                "content_object",
            )
        }),
        ("Monitoring formulaire", {
            "fields": (
                "filled_fields_count",
                "total_fields_count",
                "completion_rate",
                "duration_seconds",
                "changed_fields",
            )
        }),
        ("Données avant / après", {
            "fields": (
                "before",
                "after",
            )
        }),
        ("Informations techniques", {
            "fields": (
                "ip_address",
                "user_agent",
            )
        }),
    )

    date_hierarchy = "timestamp"

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "expediteur",
        "destinataire",
        "site",
        "rectif",
        "lu",
        "created_at",
    )
    list_filter = ("lu", "created_at")
    search_fields = (
        "expediteur__email",
        "expediteur__nom_complet",
        "destinataire__email",
        "destinataire__nom_complet",
        "contenu",
        "site__code",
        "site__nom_site",
        "rectif__titre",
    )
    readonly_fields = ("created_at",)