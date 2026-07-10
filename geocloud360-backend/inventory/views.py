from django.contrib.auth import get_user_model
from django.db import models
from django.forms.models import model_to_dict
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend

from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.filters import SearchFilter
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework_simplejwt.views import TokenObtainPairView

import os

from inventory.ai.cell_tower_inference import analyze_cell_tower_image

from .models import (
    SiteGSM,
    Equipement,
    Notification,
    ConversationGroup,
    Rectif,
    Message,
    ActivityLog,
    CustomUser,
)

from .serializers import (
    SiteGSMSerializer,
    EquipementSerializer,
    NotificationSerializer,
    ConversationGroupSerializer,
    RectifSerializer,
    MessageSerializer,
    UserMiniSerializer,
    ActivityLogSerializer,
    RegisterSerializer,
    EmailTokenObtainPairSerializer,
    ForgotPasswordSerializer,
    TechnicienLiveSerializer,
)

User = get_user_model()


def choices_to_dict(choices):
    return [{"value": value, "label": label} for value, label in choices]


def get_client_ip(request):
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def get_user_agent(request):
    return request.META.get("HTTP_USER_AGENT", "")


def clean_value(value):
    if value is None:
        return None

    if hasattr(value, "isoformat"):
        return value.isoformat()

    try:
        if hasattr(value, "url"):
            return value.url if value else None
    except ValueError:
        return None

    if hasattr(value, "pk"):
        return value.pk

    return value


def serialize_instance(instance):
    data = model_to_dict(instance)

    cleaned = {}
    for key, value in data.items():
        cleaned[key] = clean_value(value)

    return cleaned


def calculate_form_stats(request):
    excluded_keys = {
        "csrfmiddlewaretoken",
        "photo",
        "photo_echelle",
        "photo_cloture",
        "photo_groupe",
        "photo_pv",
    }

    keys = [
        key for key in request.data.keys()
        if key not in excluded_keys
    ]

    filled_keys = [
        key for key in keys
        if request.data.get(key) not in [None, "", [], {}]
    ]

    total = len(keys)
    filled = len(filled_keys)
    completion = round((filled / total) * 100, 2) if total > 0 else 0

    duration = request.data.get("form_duration_seconds") or request.data.get("duration_seconds")

    try:
        duration = int(duration) if duration not in [None, "", "null"] else None
    except Exception:
        duration = None

    return {
        "filled_fields_count": filled,
        "total_fields_count": total,
        "completion_rate": completion,
        "duration_seconds": duration,
    }


def get_changed_fields(before, after):
    changed = []

    for key, after_value in after.items():
        before_value = before.get(key)

        if str(before_value) != str(after_value):
            changed.append(key)

    return changed


def model_has_field(model_class, field_name):
    try:
        model_class._meta.get_field(field_name)
        return True
    except Exception:
        return False


def get_site_structure_count(sites_qs):
    """
    Comme tu n'as pas un modèle Structure séparé,
    on compte les sites qui ont une structure renseignée.
    """
    if model_has_field(SiteGSM, "existence_structure_support_aerien"):
        return sites_qs.filter(existence_structure_support_aerien=True).count()

    if model_has_field(SiteGSM, "type_structure"):
        return sites_qs.exclude(type_structure="").count()

    return 0


class AnalyzeImageAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        image_file = request.FILES.get("image")

        if not image_file:
            return Response(
                {"error": "Aucune image fournie."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        temp_dir = "media/temp_ai"
        os.makedirs(temp_dir, exist_ok=True)
        temp_path = os.path.join(temp_dir, image_file.name)

        with open(temp_path, "wb+") as destination:
            for chunk in image_file.chunks():
                destination.write(chunk)

        try:
            result = analyze_cell_tower_image(temp_path)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class TechnicianHeartbeatAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user

        if getattr(user, "role", None) != "TECHNICIEN":
            return Response({"detail": "Accès refusé"}, status=403)

        latitude = request.data.get("latitude")
        longitude = request.data.get("longitude")

        user.last_seen = timezone.now()

        update_fields = ["last_seen"]

        if latitude is not None:
            user.last_latitude = latitude
            update_fields.append("last_latitude")

        if longitude is not None:
            user.last_longitude = longitude
            update_fields.append("last_longitude")

        user.save(update_fields=update_fields)

        return Response({"detail": "Heartbeat reçu avec succès"})


class TechnicienLiveListAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        techniciens = CustomUser.objects.filter(
            role="TECHNICIEN"
        ).order_by("nom_complet", "email")

        serializer = TechnicienLiveSerializer(techniciens, many=True)
        return Response(serializer.data)


class SiteGSMViewSet(viewsets.ModelViewSet):
    queryset = SiteGSM.objects.all().order_by("-date_creation")
    serializer_class = SiteGSMSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    search_fields = ["nom_site", "code", "adresse", "gouvernorat"]

    def get_queryset(self):
        user = self.request.user
        qs = SiteGSM.objects.all().order_by("-date_creation")

        if getattr(user, "role", None) == "TECHNICIEN":
            return qs.filter(created_by=user)

        return qs

    def perform_create(self, serializer):
        stats = calculate_form_stats(self.request)

        obj = serializer.save(created_by=self.request.user)

        ActivityLog.objects.create(
            user=self.request.user,
            action="CREATE",
            model="SiteGSM",
            form_name="Formulaire Site GSM",
            object_id=str(obj.id),
            description=f"Création du site {obj.nom_site}",
            severity="success",
            after=serialize_instance(obj),
            changed_fields=[],
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
            filled_fields_count=stats["filled_fields_count"],
            total_fields_count=stats["total_fields_count"],
            completion_rate=stats["completion_rate"],
            duration_seconds=stats["duration_seconds"],
        )

    def perform_update(self, serializer):
        old_instance = self.get_object()
        before = serialize_instance(old_instance)

        stats = calculate_form_stats(self.request)

        obj = serializer.save()
        after = serialize_instance(obj)
        changed_fields = get_changed_fields(before, after)

        ActivityLog.objects.create(
            user=self.request.user,
            action="UPDATE",
            model="SiteGSM",
            form_name="Formulaire Site GSM",
            object_id=str(obj.id),
            description=f"Mise à jour du site {obj.nom_site}",
            severity="info",
            before=before,
            after=after,
            changed_fields=changed_fields,
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
            filled_fields_count=stats["filled_fields_count"],
            total_fields_count=stats["total_fields_count"],
            completion_rate=stats["completion_rate"],
            duration_seconds=stats["duration_seconds"],
        )

    def perform_destroy(self, instance):
        before = serialize_instance(instance)

        ActivityLog.objects.create(
            user=self.request.user,
            action="DELETE",
            model="SiteGSM",
            form_name="Formulaire Site GSM",
            object_id=str(instance.id),
            description=f"Suppression du site {instance.nom_site}",
            severity="critical",
            before=before,
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
        )

        instance.delete()


class EquipementViewSet(viewsets.ModelViewSet):
    serializer_class = EquipementSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Equipement.objects.select_related("site").all().order_by("-id")

        if getattr(user, "role", None) == "TECHNICIEN":
            return qs.filter(site__created_by=user)

        return qs

    def perform_create(self, serializer):
        stats = calculate_form_stats(self.request)

        obj = serializer.save()

        ActivityLog.objects.create(
            user=self.request.user,
            action="CREATE",
            model="Equipement",
            form_name="Formulaire Equipement",
            object_id=str(obj.id),
            description=f"Création équipement {obj.type_equipement} sur site {obj.site.code}",
            severity="success",
            after=serialize_instance(obj),
            changed_fields=[],
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
            filled_fields_count=stats["filled_fields_count"],
            total_fields_count=stats["total_fields_count"],
            completion_rate=stats["completion_rate"],
            duration_seconds=stats["duration_seconds"],
        )

    def perform_update(self, serializer):
        old_instance = self.get_object()
        before = serialize_instance(old_instance)

        stats = calculate_form_stats(self.request)

        obj = serializer.save()
        after = serialize_instance(obj)
        changed_fields = get_changed_fields(before, after)

        severity = "critical" if obj.etat == "DEFECTUEUX" else "info"
        action = "EQUIPEMENT_DEFECTUEUX" if obj.etat == "DEFECTUEUX" else "UPDATE"

        ActivityLog.objects.create(
            user=self.request.user,
            action=action,
            model="Equipement",
            form_name="Formulaire Equipement",
            object_id=str(obj.id),
            description=f"Équipement {obj.type_equipement} mis à jour sur site {obj.site.code}",
            severity=severity,
            before=before,
            after=after,
            changed_fields=changed_fields,
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
            filled_fields_count=stats["filled_fields_count"],
            total_fields_count=stats["total_fields_count"],
            completion_rate=stats["completion_rate"],
            duration_seconds=stats["duration_seconds"],
        )


class RectifViewSet(viewsets.ModelViewSet):
    serializer_class = RectifSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Rectif.objects.select_related(
            "site",
            "equipement",
            "assignee",
            "created_by",
        ).all().order_by("-date_affectation")

        if getattr(user, "role", None) == "TECHNICIEN":
            return qs.filter(
                models.Q(assignee=user) | models.Q(site__created_by=user)
            )

        return qs

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)

        ActivityLog.objects.create(
            user=self.request.user,
            action="Rectif_CREATED",
            model="Rectif",
            form_name="Formulaire Rectif",
            object_id=str(obj.id),
            description=f"Rectif créée : {obj.titre}",
            severity="warning" if obj.priorite in ["HAUTE", "CRITIQUE"] else "info",
            after=serialize_instance(obj),
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
        )

        if obj.assignee:
            Notification.objects.create(
                user=obj.assignee,
                type_notification="RECTIF_ASSIGNEE",
                titre="Nouvelle affectation Rectif",
                message=f"Vous avez été affecté au site {obj.site.nom_site} pour : {obj.titre}",
                rectif=obj,
                site=obj.site,
            )

    def perform_update(self, serializer):
        old_instance = self.get_object()
        old_assignee = old_instance.assignee
        before = serialize_instance(old_instance)

        obj = serializer.save()
        after = serialize_instance(obj)
        changed_fields = get_changed_fields(before, after)

        action = "Rectif_CLOSED" if obj.statut == "TERMINE" else "UPDATE"

        ActivityLog.objects.create(
            user=self.request.user,
            action=action,
            model="Rectif",
            form_name="Formulaire Rectif",
            object_id=str(obj.id),
            description=f"Rectif mise à jour : {obj.titre}",
            severity="success" if obj.statut == "TERMINE" else "info",
            before=before,
            after=after,
            changed_fields=changed_fields,
            ip_address=get_client_ip(self.request),
            user_agent=get_user_agent(self.request),
        )

        if obj.assignee and old_assignee != obj.assignee:
            Notification.objects.create(
                user=obj.assignee,
                type_notification="RECTIF_ASSIGNEE",
                titre="Nouvelle affectation Rectif",
                message=f"Vous avez été affecté au site {obj.site.nom_site} pour : {obj.titre}",
                rectif=obj,
                site=obj.site,
            )


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(
            user=self.request.user
        ).order_by("-created_at")

    @action(detail=True, methods=["patch"], url_path="read")
    def read(self, request, pk=None):
        notif = self.get_object()
        notif.lu = True
        notif.save(update_fields=["lu"])
        return Response(self.get_serializer(notif).data)


class ConversationGroupViewSet(viewsets.ModelViewSet):
    serializer_class = ConversationGroupSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return ConversationGroup.objects.filter(membres=self.request.user)

    def perform_create(self, serializer):
        group = serializer.save(created_by=self.request.user)
        group.membres.add(self.request.user)


class UserMiniViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = UserMiniSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return CustomUser.objects.filter(
            is_active=True
        ).exclude(id=self.request.user.id).order_by("nom_complet", "email")


class MessageViewSet(viewsets.ModelViewSet):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        return Message.objects.select_related(
            "expediteur",
            "destinataire",
            "site",
            "rectif",
            "groupe",
        ).filter(
            models.Q(expediteur=user)
            | models.Q(destinataire=user)
            | models.Q(groupe__membres=user)
        ).distinct().order_by("created_at")

    def perform_create(self, serializer):
        obj = serializer.save(expediteur=self.request.user)

        sender_name = self.request.user.nom_complet or self.request.user.email

        if obj.destinataire:
            Notification.objects.create(
                user=obj.destinataire,
                type_notification="MESSAGE_RECU",
                titre="Nouveau message",
                message=f"{sender_name} vous a envoyé un message.",
                site=obj.site,
                rectif=obj.rectif,
            )

            ActivityLog.objects.create(
                user=self.request.user,
                action="CREATE",
                model="Message",
                object_id=str(obj.id),
                description=f"Message envoyé à {obj.destinataire.nom_complet or obj.destinataire.email}",
                severity="info",
                ip_address=get_client_ip(self.request),
                user_agent=get_user_agent(self.request),
            )

        if obj.groupe:
            for membre in obj.groupe.membres.exclude(id=self.request.user.id):
                Notification.objects.create(
                    user=membre,
                    type_notification="GROUPE_MESSAGE",
                    titre=f"Nouveau message dans {obj.groupe.nom}",
                    message=f"{sender_name} a envoyé un message dans le groupe.",
                    site=obj.site,
                    rectif=obj.rectif,
                )

            ActivityLog.objects.create(
                user=self.request.user,
                action="CREATE",
                model="Message",
                object_id=str(obj.id),
                description=f"Message envoyé dans le groupe {obj.groupe.nom}",
                severity="info",
                ip_address=get_client_ip(self.request),
                user_agent=get_user_agent(self.request),
            )

    @action(detail=True, methods=["patch"], url_path="read")
    def read(self, request, pk=None):
        message = self.get_object()

        if message.destinataire != request.user and not (
            message.groupe
            and message.groupe.membres.filter(id=request.user.id).exists()
        ):
            return Response({"detail": "Accès refusé."}, status=403)

        message.lu = True
        message.save(update_fields=["lu"])

        serializer = self.get_serializer(message)
        return Response(serializer.data)


class ActivityFeedAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        logs = ActivityLog.objects.select_related("user").all()[:100]
        serializer = ActivityLogSerializer(logs, many=True)
        return Response(serializer.data)


class SiteDetailsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            site = SiteGSM.objects.select_related("created_by").get(pk=pk)
        except SiteGSM.DoesNotExist:
            return Response({"detail": "Site introuvable"}, status=404)

        equipements = Equipement.objects.filter(site=site)
        rectifs = Rectif.objects.filter(site=site).order_by("-date_affectation")

        historique = ActivityLog.objects.filter(
            models.Q(model="SiteGSM", object_id=str(site.id))
            | models.Q(model="Equipement", object_id__in=[str(x.id) for x in equipements])
            | models.Q(model="Rectif", object_id__in=[str(x.id) for x in rectifs])
        ).order_by("-timestamp")[:30]

        return Response({
            "site": SiteGSMSerializer(site).data,
            "equipements": EquipementSerializer(equipements, many=True).data,
            "rectifs": RectifSerializer(rectifs, many=True).data,
            "historique": ActivityLogSerializer(historique, many=True).data,
            "technicien_lie": site.created_by.nom_complet if site.created_by else None,
        })


class DashboardAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        sites_qs = SiteGSM.objects.all()
        equipements_qs = Equipement.objects.all()
        rectifs_qs = Rectif.objects.all()

        if getattr(user, "role", None) == "TECHNICIEN":
            sites_qs = sites_qs.filter(created_by=user)
            equipements_qs = equipements_qs.filter(site__created_by=user)
            rectifs_qs = rectifs_qs.filter(
                models.Q(assignee=user) | models.Q(site__created_by=user)
            )

        data = {
            "sites": sites_qs.count(),
            "equipements": equipements_qs.count(),
            "structures": get_site_structure_count(sites_qs),
            "rectifs": rectifs_qs.count(),
            "rectifs_a_faire": rectifs_qs.filter(statut="A_FAIRE").count(),
            "rectifs_en_cours": rectifs_qs.filter(statut="EN_COURS").count(),
            "rectifs_terminees": rectifs_qs.filter(statut="TERMINE").count(),
        }

        return Response(data)


class RegisterAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        return Response(
            {
                "message": "Compte créé avec succès.",
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "nom_complet": user.nom_complet,
                    "role": user.role,
                },
            },
            status=status.HTTP_201_CREATED,
        )


class EmailTokenObtainPairView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = EmailTokenObtainPairSerializer


class ForgotPasswordAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        return Response(
            {
                "message": "Si cet email existe, la demande de réinitialisation a été prise en compte."
            },
            status=status.HTTP_200_OK,
        )


class FormChoicesAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        bool_choices = [
            {"value": "true", "label": "Oui"},
            {"value": "false", "label": "Non"},
        ]

        structure_choices = {
            "existence_structure_support_aerien": bool_choices,
            "type_structure": [
                {"value": "MAT", "label": "Mât"},
                {"value": "PYLONET", "label": "Pylonet"},
                {"value": "CAMOUFLAGE_PALMIER", "label": "Camouflage palmier"},
                {"value": "CAMOUFLAGE_PHARE", "label": "Camouflage phare"},
                {"value": "CAMOUFLAGE_PIN", "label": "Camouflage Arbre pin"},
                {"value": "LAMPADAIRE", "label": "Lampadaire"},
                {"value": "PYLONE_STEG_HT", "label": "Pylône STEG HT"},
            ],
            "nombre_structure": [
                {"value": "1", "label": "1"},
                {"value": "2", "label": "2"},
                {"value": "3", "label": "3"},
            ],
            "type_geometrique": [
                {"value": "MONOPODE", "label": "Monopode"},
                {"value": "TRIPODE", "label": "Tripode"},
                {"value": "QUADRIPODE", "label": "Quadripode"},
            ],
            "type_installation_structure": [
                {"value": "DRAPEAU", "label": "Drapeau"},
                {"value": "HAUBANNE", "label": "Haubanné"},
                {"value": "BRACONNE", "label": "Braconné"},
            ],
            "type_support": [
                {"value": "TUBULAIRE", "label": "Tubulaire"},
                {"value": "CORNIERE", "label": "Cornière"},
                {"value": "EL_FOULEDH", "label": "El Fouledh"},
            ],
        }

        data = {
            "choices": {
                "site": {
                    "technologie": choices_to_dict(SiteGSM.TechnologieChoices.choices),
                    "gouvernorat": choices_to_dict(SiteGSM.GouvernoratChoices.choices),
                    "zone_gouvernementale": choices_to_dict(SiteGSM.ZoneGouvernementaleChoices.choices),
                    "statut_operationnel": choices_to_dict(SiteGSM.StatutOperationnelChoices.choices),
                    "niveau_criticite": choices_to_dict(SiteGSM.NiveauCriticiteChoices.choices),
                    "zone_defense": bool_choices,
                    "type_installation": choices_to_dict(SiteGSM.TypeInstallationChoices.choices),
                    "nature_installation": choices_to_dict(SiteGSM.NatureInstallationChoices.choices),
                    "cloture": bool_choices,
                    "type_cloture": choices_to_dict(SiteGSM.TypeClotureChoices.choices),
                    "type_zone": choices_to_dict(SiteGSM.TypeZoneChoices.choices),
                    "existence_echelle": bool_choices,
                    "type_echelle": choices_to_dict(SiteGSM.TypeEchelleChoices.choices),
                    "environnement": choices_to_dict(SiteGSM.EnvironnementChoices.choices),
                    "type_couverture": choices_to_dict(SiteGSM.TypeCouvertureChoices.choices),
                    "type_installation_bts": choices_to_dict(SiteGSM.TypeInstallationBTSChoices.choices),
                    "proprietaire": choices_to_dict(SiteGSM.ProprietaireChoices.choices),
                    "site_partage": bool_choices,
                    "site_partage_tt": bool_choices,
                    "site_partage_autres": bool_choices,
                    "operateur_hote": choices_to_dict(SiteGSM.OperateurHoteChoices.choices),
                    "backhauling": choices_to_dict(SiteGSM.BackhaulingChoices.choices),
                    "type_fibre": choices_to_dict(SiteGSM.TypeFibreChoices.choices),
                    "type_source_alimentation": choices_to_dict(SiteGSM.TypeSourceAlimentationChoices.choices),
                    "type_compteur": choices_to_dict(SiteGSM.TypeCompteurChoices.choices),
                    "alimentation_partage": bool_choices,
                    "boite_jonction": bool_choices,
                    "batfuse": bool_choices,
                    "onduleur": bool_choices,
                    "coffret_dc_48v": bool_choices,
                    "existence_tgbt": bool_choices,
                    "support_tgbt": choices_to_dict(SiteGSM.SupportTGBTChoices.choices),
                    "type_disjoncteur_principal": choices_to_dict(SiteGSM.TypePhaseChoices.choices),
                    "calibre_disjoncteur_principal": choices_to_dict(SiteGSM.CalibreChoices.choices),
                    "etat_coffret_tgbt": choices_to_dict(SiteGSM.EtatCoffretChoices.choices),
                    "existence_coffret_derivation": bool_choices,
                    "type_disjoncteur_derivation": choices_to_dict(SiteGSM.TypePhaseChoices.choices),
                    "calibre_disjoncteur_derivation": choices_to_dict(SiteGSM.CalibreChoices.choices),
                    "ajout_nouveau_coffret": bool_choices,
                    "disponibilite_acces": choices_to_dict(SiteGSM.DisponibiliteAccesChoices.choices),
                    "type_autorisation_acces": choices_to_dict(SiteGSM.TypeAutorisationAccesChoices.choices),
                    "modalite_autorisation": choices_to_dict(SiteGSM.ModaliteAutorisationChoices.choices),
                    "existence_camera": bool_choices,
                    "existence_controleur_acces": bool_choices,
                    "type_controleur_acces": choices_to_dict(SiteGSM.TypeControleurAccesChoices.choices),
                    "type_parcours_acces": choices_to_dict(SiteGSM.TypeParcoursAccesChoices.choices),
                    "nature_parcours_site": choices_to_dict(SiteGSM.NatureParcoursSiteChoices.choices),
                    **structure_choices,
                },
                "equipement": {
                    "type_equipement": choices_to_dict(Equipement.TypeEquipementChoices.choices),
                    "etat": choices_to_dict(Equipement.EtatChoices.choices),
                    "indoor_outdoor": choices_to_dict(Equipement.EmplacementChoices.choices),
                    "marque": choices_to_dict(Equipement.MarqueChoices.choices),
                    "bande_rru": choices_to_dict(Equipement.BandeRRUChoices.choices),
                    "source_energie": choices_to_dict(Equipement.SourceEnergieChoices.choices),
                    "existence_tgbt": bool_choices,
                    "disponibilite_extension_bts": bool_choices,
                    "existence_abri_bts": bool_choices,
                    "type_cabinet_radio": choices_to_dict(Equipement.TypeCabinetRadioChoices.choices),
                },
                "structure": structure_choices,
                "rectif": {
                    "type_rectif": choices_to_dict(Rectif.TypeRectif.choices),
                    "statut": choices_to_dict(Rectif.Statut.choices),
                    "priorite": choices_to_dict(Rectif.Priorite.choices),
                },
            },
            "dependencies": {
                "site": {
                    "gouvernorat_by_zone_gouvernementale": {
                        "ARR1": ["Bizerte", "Béja", "Jendouba", "Le Kef"],
                        "ARR2": ["Tunis", "Ariana", "Ben Arous", "Zaghouan", "La Manouba", "Nabeul"],
                        "ARR3": ["Siliana", "Sousse", "Kasserine", "Kairouan", "Monastir", "Mahdia"],
                        "ARR4": ["Sidi Bouzid", "Sfax", "Tozeur", "Gafsa"],
                        "ARR5": ["Tataouine", "Gabès", "Kébili", "Médenine"],
                    },
                    "cloture": {
                        "true": ["type_cloture"],
                        "false": ["type_zone"],
                    },
                    "existence_echelle": {
                        "true": ["type_echelle", "photo_echelle"],
                    },
                    "existence_camera": {
                        "true": ["nombre_camera"],
                    },
                    "existence_controleur_acces": {
                        "true": ["type_controleur_acces"],
                    },
                    "backhauling": {
                        "FIBRE_OPTIQUE": [
                            "type_fibre",
                            "nombre_fo",
                            "nombre_ports_tiroir",
                            "nombre_ports_occupe",
                            "site_rattachement",
                        ],
                    },
                    "existence_structure_support_aerien": {
                        "true": [
                            "type_structure",
                            "nombre_structure",
                            "type_geometrique",
                            "type_installation_structure",
                            "type_support",
                        ],
                    },
                },
                "equipement": {
                    "source_energie": {
                        "AUTRES": ["source_autre"],
                    },
                    "existence_tgbt": {
                        "true": [
                            "nombre_disjoncteur",
                            "type_disjoncteur_principal",
                            "calibre_disjoncteur_principal",
                            "section_bornier_principal",
                            "photo_tgbt",
                            "photo_disjoncteur_principal",
                        ],
                    },
                    "disponibilite_extension_bts": {
                        "true": ["dimensions_espace_extension"],
                    },
                },
            },
        }

        return Response(data)