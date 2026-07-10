from django.db import models
from django.contrib.gis.db import models as gis_models
from django.contrib.auth.models import AbstractUser
from django.conf import settings
from django.contrib.contenttypes.models import ContentType
from django.contrib.contenttypes.fields import GenericForeignKey
from django.utils import timezone
from django.core.exceptions import ValidationError
from django.contrib.auth.base_user import BaseUserManager




class CustomUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'email est obligatoire")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, password, **extra_fields)



class CustomUser(AbstractUser):
    class RoleChoices(models.TextChoices):
        ADMIN = "ADMIN", "Administrateur"
        TECHNICIEN = "TECHNICIEN", "Technicien"
    objects = CustomUserManager()
    username = None
    email = models.EmailField(unique=True, verbose_name="Email")
    nom_complet = models.CharField(max_length=150, blank=True, verbose_name="Nom complet")

    role = models.CharField(
        max_length=20,
        choices=RoleChoices.choices,
        default=RoleChoices.TECHNICIEN,
        verbose_name="Rôle",
    )
    date_creation = models.DateTimeField(auto_now_add=True, verbose_name="Date de création")
    last_seen = models.DateTimeField(null=True, blank=True)
    last_latitude = models.FloatField(null=True, blank=True)
    last_longitude = models.FloatField(null=True, blank=True)
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    class Meta:
        verbose_name = "Utilisateur"
        verbose_name_plural = "Utilisateurs"

    def __str__(self):
        return f"{self.email} ({self.role})"


class SiteGSM(models.Model):
    class TechnologieChoices(models.TextChoices):
        G2 = "2G", "2G"
        G3 = "3G", "3G"
        G4 = "4G", "4G"
        G5 = "5G", "5G"

    class StatutOperationnelChoices(models.TextChoices):
        EN_LIGNE = "EN_LIGNE", "En ligne"
        HORS_LIGNE = "HORS_LIGNE", "Hors ligne"
        MAINTENANCE = "MAINTENANCE", "En maintenance"
        PANNE = "PANNE", "Panne"
        PROBLEME_VOISINAGE = "PROBLEME_VOISINAGE", "Problème voisinage"

    class GouvernoratChoices(models.TextChoices):
        TUNIS = "Tunis", "Tunis"
        ARIANA = "Ariana", "Ariana"
        BEN_AROUS = "Ben Arous", "Ben Arous"
        ZAGHOUAN = "Zaghouan", "Zaghouan"
        MANOUBA = "La Manouba", "La Manouba"
        NABEUL = "Nabeul", "Nabeul"
        BIZERTE = "Bizerte", "Bizerte"
        BEJA = "Béja", "Béja"
        JENDOUBA = "Jendouba", "Jendouba"
        LE_KEF = "Le Kef", "Le Kef"
        SILIANA = "Siliana", "Siliana"
        SOUSSE = "Sousse", "Sousse"
        KASSERINE = "Kasserine", "Kasserine"
        KAIROUAN = "Kairouan", "Kairouan"
        MONASTIR = "Monastir", "Monastir"
        MAHDIA = "Mahdia", "Mahdia"
        SIDI_BOUZID = "Sidi Bouzid", "Sidi Bouzid"
        SFAX = "Sfax", "Sfax"
        TOZEUR = "Tozeur", "Tozeur"
        GAFSA = "Gafsa", "Gafsa"
        TATAOUINE = "Tataouine", "Tataouine"
        GABES = "Gabès", "Gabès"
        KEBILI = "Kébili", "Kébili"
        MEDENINE = "Médenine", "Médenine"

    class ZoneGouvernementaleChoices(models.TextChoices):
        ARR1 = "ARR1", "Arrondissement 1"
        ARR2 = "ARR2", "Arrondissement 2"
        ARR3 = "ARR3", "Arrondissement 3"
        ARR4 = "ARR4", "Arrondissement 4"
        ARR5 = "ARR5", "Arrondissement 5"

    class TypeInstallationChoices(models.TextChoices):
        GREENFIELD = "GREENFIELD", "Greenfield (Terrain naturel)"
        ROOFTOP = "ROOFTOP", "Roof Top (Toît de bâtiment)"

    class NatureInstallationChoices(models.TextChoices):
        TOIT_IMMEUBLE = "TOIT_IMMEUBLE", "Toît d'immeuble"
        TOIT_VILLA = "TOIT_VILLA", "Toît de Villa"
        TOIT_MAISON = "TOIT_MAISON", "Toît de maison"
        TOIT_BAT_GOUV = "TOIT_BAT_GOUV", "Toît Bâtiment Gouvernementale"
        TOIT_ABRI_STADE = "TOIT_ABRI_STADE", "Toit Abri Stade"
        BAT_ADMIN = "BAT_ADMIN", "Bâtiment Administratif"
        USINE = "USINE", "Usine/manufacture"
        HOTEL_MUSEE = "HOTEL_MUSEE", "Hôtel/Musée"
        COMPLEXE_COMMERCIAL = "COMPLEXE_COMMERCIAL", "Complexe Commercial"
        MONUMENT = "MONUMENT", "Monument (Patrimoine)"
        PONT = "PONT", "Pont"
        MOSQUEE = "MOSQUEE", "Mosquée"

    class TypeClotureChoices(models.TextChoices):
        BRIQUE_BARB = "BRIQUE_BARB", "En Brique avec Fil Barbelé en HAUT"
        BRIQUE_SANS = "BRIQUE_SANS", "En Brique sans Fil Barbelé en HAUT"
        BETON_BARB = "BETON_BARB", "En Beton Armé Avec Fil Barbelé"
        BETON_SANS = "BETON_SANS", "En Beton Armé sans fil barbelé"
        GRILLAGE_BARB = "GRILLAGE_BARB", "En Grillage Simple Torsadé (avec Fil Barbelé en Haut)"
        GRILLAGE_SANS = "GRILLAGE_SANS", "En Grillage Simple Torsadé (sans Fil Barbelé en Haut)"

    class TypeZoneChoices(models.TextChoices):
        DESERTE = "DESERTE", "Zone Déserte"
        PEUPLEE = "PEUPLEE", "Zone peuplée"
        ISOLEE = "ISOLEE", "Zone Isolée"
        SECURISEE = "SECURISEE", "Zone Sécurisée"

    class TypeEchelleChoices(models.TextChoices):
        BOIS = "BOIS", "En bois"
        METALLIQUE_SIMPLE = "METALLIQUE_SIMPLE", "Métallique simple"
        METALLIQUE_CRINOLINE = "METALLIQUE_CRINOLINE", "Métallique echelle crinoline"
        CRINOLINE_ALU = "CRINOLINE_ALU", "Crinoline en Aluminium"
        TELESCOPIQUE = "TELESCOPIQUE", "Métallique Téléscopique"

    class EnvironnementChoices(models.TextChoices):
        URBAINE_INTERIEUR = "URBAINE_INTERIEUR", "Urbaine à l'intérieur du pays"
        URBAINE_COTIERE = "URBAINE_COTIERE", "Urbaine zone Côtiére"
        URBAINE_SAHARIENNE = "URBAINE_SAHARIENNE", "Urbaine zone saharienne"
        URBAINE_MONTAGNEUSE = "URBAINE_MONTAGNEUSE", "Urbaine zone montagneuse"
        RURALE = "RURALE", "Rurale"
        RURALE_COTIERE = "RURALE_COTIERE", "Rurale zone côtiére"
        SAHARIENNE = "SAHARIENNE", "Saharienne"
        FORESTIERE = "FORESTIERE", "Forestiére"
        MONTAGNEUSE = "MONTAGNEUSE", "Montagneuse"

    class TypeCouvertureChoices(models.TextChoices):
        MACRO = "MACRO", "Macro"
        MICRO = "MICRO", "Micro"
        REPETEUR = "REPETEUR", "Répéteur"

    class TypeInstallationBTSChoices(models.TextChoices):
        INDOOR = "INDOOR", "Indoor"
        OUTDOOR = "OUTDOOR", "Outdoor"

    class ProprietaireChoices(models.TextChoices):
        TT = "TT", "TUNISIE TELECOM"
        OOREDOO = "OOREDOO", "OOREDOO TUNISIE"
        ORANGE = "ORANGE", "ORANGE TUNISIE"
        ONT = "ONT", "ONT"
        OFFICE_POSTES = "OFFICE_POSTES", "OFFICE DES POSTES"
        SERGAZ = "SERGAZ", "SERGAZ"
        SNCFT = "SNCFT", "SNCFT"
        OACA = "OACA", "OACA"
        CPG = "CPG", "CPG GAFSA"
        DEFENSE = "DEFENSE", "MINISTERE DE LA DEFENSE"
        INTERIEUR = "INTERIEUR", "MINISTERE DE L'INTERIEUR"
        SONEDE = "SONEDE", "SONEDE"
        STEG = "STEG", "STEG"
        PARTICULIER = "PARTICULIER", "PARTICULIER"
        AUTRES = "AUTRES", "AUTRES"
    class NiveauCriticiteChoices(models.TextChoices):
        NORMAL = "NORMAL", "Normal"
        SENSIBLE = "SENSIBLE", "Sensible"
        CRITIQUE = "CRITIQUE", "Critique"
        MILITAIRE = "MILITAIRE", "Zone militaire / Défense"
    class OperateurHoteChoices(models.TextChoices):
        TT = "TT", "TUNISIE TELECOM"
        OOREDOO = "OOREDOO", "OOREDOO TUNISIE"
        ORANGE = "ORANGE", "ORANGE TUNISIE"
        ONT = "ONT", "ONT"
        SERGAZ = "SERGAZ", "SERGAZ"
        SNCFT = "SNCFT", "SNCFT"

    class BackhaulingChoices(models.TextChoices):
        FIBRE_OPTIQUE = "FIBRE_OPTIQUE", "Fibre Optique"
        FAISCEAU_HERTZIEN = "FAISCEAU_HERTZIEN", "Faisceau Hertizien"

    class TypeFibreChoices(models.TextChoices):
        MONOMODE = "MONOMODE", "Monomode"
        MULTIMODE = "MULTIMODE", "Multimode"

    class TypeSourceAlimentationChoices(models.TextChoices):
        STEG = "STEG", "STEG"
        GROUPE_ELECTROGENE = "GROUPE_ELECTROGENE", "GROUPE ELECTROGENE"
        PHOTOVOLTAIQUE = "PHOTOVOLTAIQUE", "PHOTOVOLTAIQUE"
        HYBRIDE_STEG_GROUPE = "HYBRIDE_STEG_GROUPE", "HYBRIDE (STEG-GROUPE ELECTROGENE)"
        HYBRIDE_STEG_PV = "HYBRIDE_STEG_PV", "HYBRIDE (STEG-PHOTOVOLTAIQUE)"
        HYBRIDE_PV_GROUPE = "HYBRIDE_PV_GROUPE", "HYBRIDE (PHOTOVOLTAIQUE-GROUPE ELECTROGENE)"

    class TypeCompteurChoices(models.TextChoices):
        INDEPENDANT = "INDEPENDANT", "Indépendant"
        DIVISIONNAIRE = "DIVISIONNAIRE", "Divisionnaire (Sous Comptage)"
        COMMUN = "COMMUN", "Compteur Commun"
        AUCUN = "AUCUN", "Pas de Compteur"

    class SupportTGBTChoices(models.TextChoices):
        MONOTUBE_SOCLE = "MONOTUBE_SOCLE", "Monotube En Acier galvanisé sur socle"
        MONOTUBE_HEA = "MONOTUBE_HEA", "Monotube En Acier galvanisé sur HEA"
        FER_CARRE_SOCLE = "FER_CARRE_SOCLE", "Structure en Fer Carré Galvanisé sur Socle"
        FER_CARRE_HEA = "FER_CARRE_HEA", "Structure en Fer Carré Galvanisé sur HEA"
        CONTRE_MUR = "CONTRE_MUR", "Contre le Mur"
        CONTRE_LEG = "CONTRE_LEG", "Contre Leg Pylone/Pylonet"

    class EtatCoffretChoices(models.TextChoices):
        BON = "BON", "Bon"
        MOYEN = "MOYEN", "Moyen"
        MAUVAIS = "MAUVAIS", "Mauvais"

    class TypePhaseChoices(models.TextChoices):
        MONOPHASE = "MONOPHASE", "Monophasé (1P)"
        TRIPHASE = "TRIPHASE", "Triphasé (3P)"

    class CalibreChoices(models.TextChoices):
        C2X10 = "2x10", "2x10"
        C2X16 = "2x16", "2x16"
        C2X20 = "2x20", "2x20"
        C2X25 = "2x25", "2x25"
        C2X32 = "2x32", "2x32"
        C2X40 = "2x40", "2x40"
        C2X50 = "2x50", "2x50"
        C2X63 = "2x63", "2x63"
        C2X80 = "2x80", "2x80"
        C2X100 = "2x100", "2x100"
        C2X120 = "2x120", "2x120"
        C2X140 = "2x140", "2x140"
        C2X160 = "2x160", "2x160"
        C2X180 = "2x180", "2x180"
        C2X200 = "2x200", "2x200"
        C4X10 = "4x10", "4x10"
        C4X16 = "4x16", "4x16"
        C4X20 = "4x20", "4x20"
        C4X25 = "4x25", "4x25"
        C4X32 = "4x32", "4x32"
        C4X40 = "4x40", "4x40"
        C4X50 = "4x50", "4x50"
        C4X63 = "4x63", "4x63"
        C4X80 = "4x80", "4x80"
        C4X100 = "4x100", "4x100"
        C4X120 = "4x120", "4x120"
        C4X140 = "4x140", "4x140"
        C4X160 = "4x160", "4x160"
        C4X180 = "4x180", "4x180"
        C4X200 = "4x200", "4x200"


    class TypeShelterChoices(models.TextChoices):
        SHELTER_TERRE = "SHELTER_TERRE", "Shelter sur Terre"
        SHELTER_TOIT = "SHELTER_TOIT", "Shelter sur Toît"

    class OperateurPartageChoices(models.TextChoices):
        OOREDOO = "OOREDOO", "OOREDOO"
        ORANGE = "ORANGE", "ORANGE"
        DEFENSE = "DEFENSE", "Défense"
        INTERIEUR = "INTERIEUR", "Intérieur"
        ONT = "ONT", "ONT"

    class TypePartageChoices(models.TextChoices):
        STRUCTURE_SURFACE_ENERGIE = "STRUCTURE_SURFACE_ENERGIE", "Partage Structure, surface & Energie"
        ANTENNES_SURFACE_ENERGIE = "ANTENNES_SURFACE_ENERGIE", "Partage Antennes Radio, surface & Energie"
        FH_SURFACE_ENERGIE = "FH_SURFACE_ENERGIE", "Partage FH, surface & Energie"

    class DisponibiliteAccesChoices(models.TextChoices):
        H8_18_5J = "8_18_5J", "de 8h à 18h - 5/7"
        H8_18_6J = "8_18_6J", "de 8h à 18h - 6/7"
        H8_18_7J = "8_18_7J", "de 8h à 18h - 7/7"
        H24_24_5J = "24_24_5J", "24/24 - 5/7"
        H24_24_6J = "24_24_6J", "24/24 - 6/7"
        H24_24_7J = "24_24_7J", "24/24 - 7/7"

    class TypeAutorisationAccesChoices(models.TextChoices):
        ENTREE_LIBRE = "ENTREE_LIBRE", "Entrée libre"
        PROPRIETAIRE_PRESENT = "PROPRIETAIRE_PRESENT", "Propriétaire présent sur les lieux"
        RESP_TT = "RESP_TT", "Accompagné par Responsable TT"
        RESP_OO = "RESP_OO", "Accompagné par Responsable OO"
        RESP_ORANGE = "RESP_ORANGE", "Accompagné par Responsable ORG"
        RESP_ONT = "RESP_ONT", "Accompagné par Responsable ONT"
        MIN_INTERIEUR = "MIN_INTERIEUR", "Représentant du ministère de l'intérieur"
        MIN_DEFENSE = "MIN_DEFENSE", "Représentant du ministère de la défense"
        ORGANISME_LOUEUR = "ORGANISME_LOUEUR", "Représentant Société/Organisme louante"

    class ModaliteAutorisationChoices(models.TextChoices):
        TELEPHONE = "TELEPHONE", "Demande d'accès par téléphone"
        MAIL = "MAIL", "Demande par mail"
        TICKET = "TICKET", "Demande par ticket d'accès"
        MIN_INTERIEUR = "MIN_INTERIEUR", "Autorisation ministère de l'intérieur"
        MIN_DEFENSE = "MIN_DEFENSE", "Autorisation ministère de la défense"
        MIN_AGRICULTURE = "MIN_AGRICULTURE", "Autorisation ministère de l'Agriculture"
        TRAVERSER_SAHARA = "TRAVERSER_SAHARA", "Autorisation de traverser les territoires sahariens"

    class TypeControleurAccesChoices(models.TextChoices):
        AVEC_PAVE = "AVEC_PAVE", "Avec pavé numérique de verrouillage/déverrouillage"
        SANS_PAVE = "SANS_PAVE", "Sans pavé numérique de verrouillage/déverrouillage"
        RELIE_CAMERA = "RELIE_CAMERA", "Relié aux caméras de surveillance"

    class TypeParcoursAccesChoices(models.TextChoices):
        AVENUE_PRINCIPALE = "AVENUE_PRINCIPALE", "Site sur avenue principale"
        VILLE_ARABE = "VILLE_ARABE", "À l'intérieur d'une ville arabe"
        RUELLE_LARGE = "RUELLE_LARGE", "Dans une ruelle large"
        RUELLE_SERREE = "RUELLE_SERREE", "Dans une ruelle serrée"
        ACCESSIBLE_PARTOUT = "ACCESSIBLE_PARTOUT", "Accessible partout sans obstacle"

    class NatureParcoursSiteChoices(models.TextChoices):
        MONTAGNEUSE_ROCHEUSE = "MONTAGNEUSE_ROCHEUSE", "Zone montagneuse et rocheuse"
        INONDABLE = "INONDABLE", "Zone inondable"
        PROCHE_RIVIERE = "PROCHE_RIVIERE", "À proximité d'une rivière"
        SAHARIENNE_SABLEUSE = "SAHARIENNE_SABLEUSE", "Zone saharienne sableuse"
        ROUTE_PUIS_PISTE = "ROUTE_PUIS_PISTE", "Route puis piste"
        PISTE_LONGUE_DISTANCE = "PISTE_LONGUE_DISTANCE", "Piste longue distance"

    nom_site = models.CharField(max_length=150, verbose_name="Nom du site")
    code = models.CharField(max_length=50, unique=True, verbose_name="Code du site")
    adresse = models.TextField(blank=True, verbose_name="Adresse")

    gouvernorat = models.CharField(
        max_length=50,
        choices=GouvernoratChoices.choices,
        blank=True,
        verbose_name="Gouvernorat",
    )
    zone_gouvernementale = models.CharField(
        max_length=30,
        choices=ZoneGouvernementaleChoices.choices,
        blank=True,
        verbose_name="Zone gouvernementale",
    )
    statut_operationnel = models.CharField(
        max_length=40,
        choices=StatutOperationnelChoices.choices,
        default=StatutOperationnelChoices.EN_LIGNE,
        verbose_name="Statut opérationnel"
)

    raison_hors_ligne = models.TextField(blank=True, verbose_name="Raison hors ligne / panne")
    date_hors_ligne = models.DateTimeField(null=True, blank=True, verbose_name="Date hors ligne")
    location = gis_models.PointField(
        geography=True,
        verbose_name="Coordonnées GPS",
        help_text="Format : POINT(longitude latitude)",
    )
    altitude = models.FloatField(null=True, blank=True, verbose_name="Altitude")
    type_zone_auto = models.CharField(max_length=100, blank=True, verbose_name="Zone détectée automatiquement")
    date_survey = models.DateField(null=True, blank=True, verbose_name="Date survey")

    niveau_criticite = models.CharField(
        max_length=30,
        choices=NiveauCriticiteChoices.choices,
        default=NiveauCriticiteChoices.NORMAL,
        verbose_name="Niveau de criticité"
)

    zone_defense = models.BooleanField(
        default=False,
        verbose_name="Site lié Défense / Militaire"
)

    restriction_acces = models.TextField(
        blank=True,
        verbose_name="Restrictions d'accès"
)

    technologie = models.CharField(
        max_length=20,
        choices=TechnologieChoices.choices,
        blank=True,
        verbose_name="Technologie",
    )

    type_installation = models.CharField(
        max_length=20,
        choices=TypeInstallationChoices.choices,
        blank=True,
        verbose_name="Type d'installation site",
    )
    nature_installation = models.CharField(
        max_length=30,
        choices=NatureInstallationChoices.choices,
        blank=True,
        verbose_name="Nature d'installation du site",
    )

    existence_echelle = models.BooleanField(null=True, blank=True, verbose_name="Existence échelle")
    type_echelle = models.CharField(
        max_length=30,
        choices=TypeEchelleChoices.choices,
        blank=True,
        verbose_name="Type d'échelle",
    )

    hauteur_immeuble = models.FloatField(null=True, blank=True, verbose_name="Hauteur immeuble/maison (m)")
    nombre_etage = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre d'étages")
    largeur_escalier = models.FloatField(null=True, blank=True, verbose_name="Largeur escalier (m)")
    hauteur_rampe = models.FloatField(null=True, blank=True, verbose_name="Hauteur de la rampe (m)")
    largeur_porte_principale = models.FloatField(null=True, blank=True, verbose_name="Largeur porte principale (m)")
    largeur_porte_toit = models.FloatField(null=True, blank=True, verbose_name="Largeur porte accès toit (m)")

    surface_totale = models.FloatField(null=True, blank=True, verbose_name="Surface totale (m²)")
    surface_occupee = models.FloatField(null=True, blank=True, verbose_name="Surface occupée (m²)")
    surface_disponible = models.FloatField(null=True, blank=True, verbose_name="Surface disponible (m²)")

    cloture = models.BooleanField(null=True, blank=True, verbose_name="Clôture du site")
    type_cloture = models.CharField(
        max_length=30,
        choices=TypeClotureChoices.choices,
        blank=True,
        verbose_name="Type de clôture",
    )
    type_zone = models.CharField(
        max_length=20,
        choices=TypeZoneChoices.choices,
        blank=True,
        verbose_name="Type de zone",
    )

    environnement = models.CharField(
        max_length=30,
        choices=EnvironnementChoices.choices,
        blank=True,
        verbose_name="Nature d'environnement site",
    )
    type_couverture = models.CharField(
        max_length=20,
        choices=TypeCouvertureChoices.choices,
        blank=True,
        verbose_name="Type de couverture",
    )
    type_installation_bts = models.CharField(
        max_length=20,
        choices=TypeInstallationBTSChoices.choices,
        blank=True,
        verbose_name="Type installation BTS",
    )

    cdc_hauteur_sol = models.FloatField(null=True, blank=True, verbose_name="CDC - Hauteur/sol (m)")
    cdc_longueur_totale = models.FloatField(null=True, blank=True, verbose_name="CDC - Longueur totale (m)")
    cdc_largeur = models.FloatField(null=True, blank=True, verbose_name="CDC - Largeur (m)")
    nombre_salles_utilisees = models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Nombre de salles utilisées")
    salle_1_largeur = models.FloatField(null=True, blank=True, verbose_name="Salle 1 - Largeur (m)")
    salle_1_longueur = models.FloatField(null=True, blank=True, verbose_name="Salle 1 - Longueur (m)")
    salle_1_hauteur = models.FloatField(null=True, blank=True, verbose_name="Salle 1 - Hauteur (m)")
    salle_1_surface = models.FloatField(null=True, blank=True, verbose_name="Salle 1 - Surface (m²)")
    type_shelter = models.CharField(max_length=30, choices=TypeShelterChoices.choices, blank=True, verbose_name="Type shelter")

    proprietaire = models.CharField(
        max_length=25,
        choices=ProprietaireChoices.choices,
        blank=True,
        verbose_name="Propriété du site",
    )
    nom_proprietaire = models.CharField(max_length=150, blank=True, verbose_name="Nom du propriétaire libre")

    site_partage = models.BooleanField(null=True, blank=True, verbose_name="Site partagé")
    site_partage_tt = models.BooleanField(null=True, blank=True, verbose_name="Existence de partages chez TT")
    operateur_partage_tt = models.CharField(max_length=30, choices=OperateurPartageChoices.choices, blank=True, verbose_name="Opérateur / organisme concerné chez TT")
    type_partage_tt = models.CharField(max_length=40, choices=TypePartageChoices.choices, blank=True, verbose_name="Type de partage chez TT")
    site_partage_autres = models.BooleanField(null=True, blank=True, verbose_name="Existence de partages chez autres")
    type_partage_autres = models.CharField(max_length=40, choices=TypePartageChoices.choices, blank=True, verbose_name="Type de partage chez autres")

    operateur_hote = models.CharField(
        max_length=20,
        choices=OperateurHoteChoices.choices,
        blank=True,
        verbose_name="Opérateur hôte",
    )
    nombre_invite = models.PositiveSmallIntegerField(null=True, blank=True, verbose_name="Nombre d'invités")

    invite_01_operateur = models.CharField(max_length=100, blank=True, verbose_name="Opérateur invité 01")
    invite_01_code_site = models.CharField(max_length=100, blank=True, verbose_name="Code site invité 01")
    invite_01_nom_site = models.CharField(max_length=150, blank=True, verbose_name="Nom site invité 01")

    invite_02_operateur = models.CharField(max_length=100, blank=True, verbose_name="Opérateur invité 02")
    invite_02_code_site = models.CharField(max_length=100, blank=True, verbose_name="Code site invité 02")
    invite_02_nom_site = models.CharField(max_length=150, blank=True, verbose_name="Nom site invité 02")

    invite_03_operateur = models.CharField(max_length=100, blank=True, verbose_name="Opérateur invité 03")
    invite_03_code_site = models.CharField(max_length=100, blank=True, verbose_name="Code site invité 03")
    invite_03_nom_site = models.CharField(max_length=150, blank=True, verbose_name="Nom site invité 03")

    disponibilite_acces = models.CharField(max_length=30, choices=DisponibiliteAccesChoices.choices, blank=True, verbose_name="Disponibilité d'accès au site")
    type_autorisation_acces = models.CharField(max_length=40, choices=TypeAutorisationAccesChoices.choices, blank=True, verbose_name="Type d'autorisation d'accès")
    modalite_autorisation = models.CharField(max_length=40, choices=ModaliteAutorisationChoices.choices, blank=True, verbose_name="Modalité d'autorisation")
    existence_camera = models.BooleanField(null=True, blank=True, verbose_name="Existence caméra de surveillance")
    nombre_camera = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre de caméras")
    existence_controleur_acces = models.BooleanField(null=True, blank=True, verbose_name="Existence contrôleur d'accès à distance")
    type_controleur_acces = models.CharField(max_length=30, choices=TypeControleurAccesChoices.choices, blank=True, verbose_name="Type contrôleur d'accès")
    type_parcours_acces = models.CharField(max_length=40, choices=TypeParcoursAccesChoices.choices, blank=True, verbose_name="Type de parcours pour l'accès au site")
    nature_parcours_site = models.CharField(max_length=40, choices=NatureParcoursSiteChoices.choices, blank=True, verbose_name="Nature de parcours pour le site")
    longueur_piste = models.FloatField(null=True, blank=True, verbose_name="Longueur de piste (m)")

    backhauling = models.CharField(
        max_length=30,
        choices=BackhaulingChoices.choices,
        blank=True,
        verbose_name="Backhauling",
    )
    type_fibre = models.CharField(
        max_length=40,
        choices=TypeFibreChoices.choices,
        blank=True,
        verbose_name="Type de fibre",
    )
    nombre_fo = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre de FO")
    nombre_ports_tiroir = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre de ports au tiroir optique")
    nombre_ports_occupe = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre de ports occupés")
    site_rattachement = models.CharField(max_length=150, blank=True, verbose_name="Site/Central de rattachement")

    type_source_alimentation = models.CharField(
        max_length=30,
        choices=TypeSourceAlimentationChoices.choices,
        blank=True,
        verbose_name="Type source alimentation",
    )
    type_compteur = models.CharField(
        max_length=40,
        choices=TypeCompteurChoices.choices,
        blank=True,
        verbose_name="Type compteur",
    )
    alimentation_partage = models.BooleanField(null=True, blank=True, verbose_name="Alimentation partagée")

    modele_groupe = models.CharField(max_length=120, blank=True, verbose_name="Modèle groupe électrogène")
    numero_serie_groupe = models.CharField(max_length=120, blank=True, verbose_name="N° série groupe électrogène")
    puissance_kva = models.FloatField(null=True, blank=True, verbose_name="Puissance kVA")
    puissance_kw = models.FloatField(null=True, blank=True, verbose_name="Puissance kW")
    tension_principale = models.FloatField(null=True, blank=True, verbose_name="Tension principale")
    tension_disponible = models.FloatField(null=True, blank=True, verbose_name="Tension disponible")
    autonomie = models.FloatField(null=True, blank=True, verbose_name="Autonomie")
    capacite_reservoir = models.FloatField(null=True, blank=True, verbose_name="Capacité réservoir")
    longueur_groupe = models.FloatField(null=True, blank=True, verbose_name="Longueur groupe")
    largeur_groupe = models.FloatField(null=True, blank=True, verbose_name="Largeur groupe")
    hauteur_groupe = models.FloatField(null=True, blank=True, verbose_name="Hauteur groupe")

    nombre_panneaux_pv = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre panneaux PV")
    surface_occupee_pv = models.FloatField(null=True, blank=True, verbose_name="Surface occupée PV")
    nombre_batteries_pv = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre batteries PV")
    nombre_elements_par_batterie = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre d'éléments par batterie")
    boite_jonction = models.BooleanField(null=True, blank=True, verbose_name="Existence boîte jonction")
    batfuse = models.BooleanField(null=True, blank=True, verbose_name="Existence BatFuse")
    onduleur = models.BooleanField(null=True, blank=True, verbose_name="Existence onduleur")
    coffret_dc_48v = models.BooleanField(null=True, blank=True, verbose_name="Existence coffret DC 48v")

    existence_tgbt = models.BooleanField(null=True, blank=True, verbose_name="Existence TGBT")
    support_tgbt = models.CharField(
        max_length=30,
        choices=SupportTGBTChoices.choices,
        blank=True,
        verbose_name="Support TGBT",
    )
    nombre_disjoncteur = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre disjoncteur TGBT")
    type_disjoncteur_principal = models.CharField(
        max_length=15,
        choices=TypePhaseChoices.choices,
        blank=True,
        verbose_name="Type disjoncteur principal",
    )
    calibre_disjoncteur_principal = models.CharField(
        max_length=30,
        choices=CalibreChoices.choices,
        blank=True,
        verbose_name="Calibre disjoncteur principal",
    )
    etat_coffret_tgbt = models.CharField(
        max_length=30,
        choices=EtatCoffretChoices.choices,
        blank=True,
        verbose_name="État coffret TGBT",
    )

    existence_coffret_derivation = models.BooleanField(null=True, blank=True, verbose_name="Existence coffret dérivation")
    nombre_disjoncteur_derivation = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre disjoncteur dérivation")
    type_disjoncteur_derivation = models.CharField(
        max_length=15,
        choices=TypePhaseChoices.choices,
        blank=True,
        verbose_name="Type disjoncteur dérivation",
    )
    calibre_disjoncteur_derivation = models.CharField(
        max_length=30,
        choices=CalibreChoices.choices,
        blank=True,
        verbose_name="Calibre disjoncteur dérivation",
    )
    destination_disjoncteur_derivation = models.CharField(max_length=150, blank=True, verbose_name="Destination disjoncteur dérivation")
    ajout_nouveau_coffret = models.BooleanField(null=True, blank=True, verbose_name="Possibilité ajout nouveau coffret")

    photo = models.ImageField(upload_to="sites/%Y/%m/%d/", null=True, blank=True, verbose_name="Photo façade du site")
    photo_echelle = models.ImageField(upload_to="sites/echelles/%Y/%m/%d/", null=True, blank=True, verbose_name="Photo échelle")
    photo_cloture = models.ImageField(upload_to="sites/clotures/%Y/%m/%d/", null=True, blank=True, verbose_name="Photo clôture")
    photo_groupe = models.ImageField(upload_to="sites/groupes/%Y/%m/%d/", null=True, blank=True, verbose_name="Photo principale groupe")
    photo_pv = models.ImageField(upload_to="sites/pv/%Y/%m/%d/", null=True, blank=True, verbose_name="Photo générale PV")

    date_creation = models.DateTimeField(auto_now_add=True, verbose_name="Date de création")
    date_modification = models.DateTimeField(auto_now=True, verbose_name="Date de modification")

    form_duration_seconds = models.IntegerField(
        null=True,
        blank=True,
        verbose_name="Temps de remplissage du formulaire (secondes)"
    )
    created_by = models.ForeignKey(
        "CustomUser",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_sites",
        verbose_name="Créé par",
    )

    class Meta:
        verbose_name = "Site GSM"
        verbose_name_plural = "Sites GSM"
        ordering = ["-date_creation"]

    def clean(self):
        super().clean()

        rooftop_natures = {
            self.NatureInstallationChoices.TOIT_IMMEUBLE,
            self.NatureInstallationChoices.TOIT_VILLA,
            self.NatureInstallationChoices.TOIT_MAISON,
            self.NatureInstallationChoices.TOIT_BAT_GOUV,
            self.NatureInstallationChoices.TOIT_ABRI_STADE,
            self.NatureInstallationChoices.BAT_ADMIN,
            self.NatureInstallationChoices.USINE,
            self.NatureInstallationChoices.HOTEL_MUSEE,
            self.NatureInstallationChoices.COMPLEXE_COMMERCIAL,
            self.NatureInstallationChoices.MONUMENT,
            self.NatureInstallationChoices.PONT,
            self.NatureInstallationChoices.MOSQUEE,
        }

        arrondissement_to_gouvernorats = {
            self.ZoneGouvernementaleChoices.ARR1: ["Bizerte", "Béja", "Jendouba", "Le Kef"],
            self.ZoneGouvernementaleChoices.ARR2: ["Tunis", "Ariana", "Ben Arous", "Zaghouan", "La Manouba", "Nabeul"],
            self.ZoneGouvernementaleChoices.ARR3: ["Siliana", "Sousse", "Kasserine", "Kairouan", "Monastir", "Mahdia"],
            self.ZoneGouvernementaleChoices.ARR4: ["Sidi Bouzid", "Sfax", "Tozeur", "Gafsa"],
            self.ZoneGouvernementaleChoices.ARR5: ["Tataouine", "Gabès", "Kébili", "Médenine"],
        }

        if self.zone_gouvernementale and self.gouvernorat:
            allowed_gouvernorats = arrondissement_to_gouvernorats.get(self.zone_gouvernementale, [])
            if self.gouvernorat not in allowed_gouvernorats:
                raise ValidationError({
                    "gouvernorat": f"Le gouvernorat '{self.gouvernorat}' n'appartient pas à {self.get_zone_gouvernementale_display()}."
                })

        if self.cloture is False and self.type_cloture:
            raise ValidationError({
                "type_cloture": "Le type de clôture doit être vide si clôture = non."
            })

        if self.cloture is True and self.type_zone:
            raise ValidationError({
                "type_zone": "Le type de zone ne doit être utilisé que si clôture = non."
            })

        rooftop_related_values = [
            self.nature_installation,
            self.existence_echelle,
            self.type_echelle,
            self.hauteur_immeuble,
            self.nombre_etage,
            self.largeur_escalier,
            self.hauteur_rampe,
            self.largeur_porte_principale,
            self.largeur_porte_toit,
        ]

        if self.type_installation == self.TypeInstallationChoices.GREENFIELD:
            if any(value not in [None, "", []] for value in rooftop_related_values):
                raise ValidationError({
                    "type_installation": "Les champs Rooftop doivent rester vides si le type d'installation est Greenfield."
                })

        if self.type_installation == self.TypeInstallationChoices.ROOFTOP:
            if self.nature_installation and self.nature_installation not in rooftop_natures:
                raise ValidationError({
                    "nature_installation": "Nature d'installation Rooftop invalide."
                })

        if self.existence_echelle is False and self.type_echelle:
            raise ValidationError({
                "type_echelle": "Le type d'échelle doit être vide si existence échelle = non."
            })

        sharing_fields = [
            self.operateur_hote,
            self.nombre_invite,
            self.invite_01_operateur,
            self.invite_01_code_site,
            self.invite_01_nom_site,
            self.invite_02_operateur,
            self.invite_02_code_site,
            self.invite_02_nom_site,
            self.invite_03_operateur,
            self.invite_03_code_site,
            self.invite_03_nom_site,
        ]

        if self.site_partage is False and any(value not in [None, "", []] for value in sharing_fields):
            raise ValidationError({
                "site_partage": "Les champs de partage doivent être vides si site_partage = non."
            })

        if self.nombre_invite is not None and self.nombre_invite not in [1, 2, 3]:
            raise ValidationError({
                "nombre_invite": "Le nombre d'invités doit être 1, 2 ou 3."
            })

        fibre_fields = [
            self.type_fibre,
            self.nombre_fo,
            self.nombre_ports_tiroir,
            self.nombre_ports_occupe,
            self.site_rattachement,
        ]

        if self.backhauling != self.BackhaulingChoices.FIBRE_OPTIQUE:
            if any(value not in [None, "", []] for value in fibre_fields):
                raise ValidationError({
                    "backhauling": "Les détails fibre ne sont autorisés que pour Fibre Optique."
                })

        group_sources = {
            self.TypeSourceAlimentationChoices.GROUPE_ELECTROGENE,
            self.TypeSourceAlimentationChoices.HYBRIDE_STEG_GROUPE,
            self.TypeSourceAlimentationChoices.HYBRIDE_PV_GROUPE,
        }

        group_fields = [
            self.modele_groupe,
            self.numero_serie_groupe,
            self.puissance_kva,
            self.puissance_kw,
            self.tension_principale,
            self.tension_disponible,
            self.autonomie,
            self.capacite_reservoir,
            self.longueur_groupe,
            self.largeur_groupe,
            self.hauteur_groupe,
        ]

        if self.type_source_alimentation not in group_sources:
            if any(value not in [None, "", []] for value in group_fields):
                raise ValidationError({
                    "type_source_alimentation": "Les détails groupe concernent uniquement les sources avec groupe électrogène."
                })

        pv_sources = {
            self.TypeSourceAlimentationChoices.PHOTOVOLTAIQUE,
            self.TypeSourceAlimentationChoices.HYBRIDE_STEG_PV,
            self.TypeSourceAlimentationChoices.HYBRIDE_PV_GROUPE,
        }

        pv_fields = [
            self.nombre_panneaux_pv,
            self.surface_occupee_pv,
            self.nombre_batteries_pv,
            self.nombre_elements_par_batterie,
            self.boite_jonction,
            self.batfuse,
            self.onduleur,
            self.coffret_dc_48v,
        ]

        if self.type_source_alimentation not in pv_sources:
            if any(value not in [None, "", []] for value in pv_fields):
                raise ValidationError({
                    "type_source_alimentation": "Les détails PV concernent uniquement les sources photovoltaïques."
                })

        tgbt_fields = [
            self.support_tgbt,
            self.nombre_disjoncteur,
            self.type_disjoncteur_principal,
            self.calibre_disjoncteur_principal,
            self.etat_coffret_tgbt,
        ]

        if self.existence_tgbt is False:
            if any(value not in [None, "", []] for value in tgbt_fields):
                raise ValidationError({
                    "existence_tgbt": "Les champs TGBT doivent être vides si existence_tgbt = non."
                })

        derivation_fields = [
            self.nombre_disjoncteur_derivation,
            self.type_disjoncteur_derivation,
            self.calibre_disjoncteur_derivation,
            self.destination_disjoncteur_derivation,
            self.ajout_nouveau_coffret,
        ]

        if self.existence_coffret_derivation is False:
            if any(value not in [None, "", []] for value in derivation_fields):
                raise ValidationError({
                    "existence_coffret_derivation": "Les champs coffret dérivation doivent être vides si ce bloc = non."
                })

        if self.type_installation_bts == self.TypeInstallationBTSChoices.OUTDOOR:
            indoor_fields = [
                self.nombre_salles_utilisees,
                self.salle_1_largeur,
                self.salle_1_longueur,
                self.salle_1_hauteur,
                self.salle_1_surface,
                self.type_shelter,
            ]
            if any(value not in [None, "", []] for value in indoor_fields):
                raise ValidationError({
                    "type_installation_bts": "Les champs salle/shelter sont réservés au BTS Indoor."
                })

        if self.site_partage_tt is False and any(value not in [None, "", []] for value in [self.operateur_partage_tt, self.type_partage_tt]):
            raise ValidationError({
                "site_partage_tt": "Les champs partage TT doivent être vides si partage TT = non."
            })

        if self.site_partage_autres is False and self.type_partage_autres:
            raise ValidationError({
                "site_partage_autres": "Le type de partage autres doit être vide si partage autres = non."
            })

        if self.existence_camera is False and self.nombre_camera is not None:
            raise ValidationError({
                "nombre_camera": "Le nombre de caméras doit être vide si existence caméra = non."
            })

        if self.existence_controleur_acces is False and self.type_controleur_acces:
            raise ValidationError({
                "type_controleur_acces": "Le type contrôleur doit être vide si contrôleur d'accès = non."
            })

        if self.nature_parcours_site not in [
            self.NatureParcoursSiteChoices.ROUTE_PUIS_PISTE,
            self.NatureParcoursSiteChoices.PISTE_LONGUE_DISTANCE,
        ] and self.longueur_piste is not None:
            raise ValidationError({
                "longueur_piste": "La longueur de piste est autorisée uniquement pour route puis piste ou piste longue distance."
            })

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.nom_site} ({self.code})"

# ============================================================
# CLASSE Equipement — à remplacer dans models.py
# Basée sur le formulaire Excel d'inventaire terrain (Feuil1 + Feuil2)
# ============================================================

class Equipement(models.Model):

    # ── Choices ────────────────────────────────────────────────────────────────

    class TypeEquipementChoices(models.TextChoices):
        BTS          = "BTS",          "BTS / Node B"
        RRU          = "RRU",          "RRU"
        BATTERIE     = "BATTERIE",     "Batterie"
        COMBINER     = "COMBINER",     "Combiner"
        TMA          = "TMA",          "TMA"
        CABINET_RADIO = "CABINET_RADIO", "Cabinet Radio (Énergie)"
        EQUIPEMENT_OOREDOO = "EQUIPEMENT_OOREDOO", "Équipement Ooredoo"
        EQUIPEMENT_ORANGE  = "EQUIPEMENT_ORANGE",  "Équipement Orange"
        AUTRE        = "AUTRE",        "Autre"

    class EtatChoices(models.TextChoices):
        OK          = "OK",          "OK"
        DEFECTUEUX  = "DEFECTUEUX",  "Défectueux"
        MAINTENANCE = "MAINTENANCE", "En maintenance"

    class EmplacementChoices(models.TextChoices):
        INDOOR               = "INDOOR",               "Indoor"
        OUTDOOR              = "OUTDOOR",               "Outdoor"
        BAS_PIED_STRUCTURE   = "BAS_PIED_STRUCTURE",   "En bas au pied du structure"
        DERRIERE_ANTENNES    = "DERRIERE_ANTENNES",    "Derrière les antennes"
        CONTRE_PIED          = "CONTRE_PIED",          "Contre pied structure"
        CONTRE_SUPPORT_RRU   = "CONTRE_SUPPORT_RRU",   "Contre support RRU"
        BAS_STRUCTURE        = "BAS_STRUCTURE",        "En bas structure"

    class MarqueChoices(models.TextChoices):
        ERICSSON      = "ERICSSON",      "Ericsson"
        NOKIA_SIEMENS = "NOKIA_SIEMENS", "Nokia Siemens"
        HUAWEI        = "HUAWEI",        "Huawei"
        AUTRE         = "AUTRE",         "Autre"

    class BandeRRUChoices(models.TextChoices):
        B800      = "800",       "RRU 800"
        B900      = "900",       "RRU 900"
        B1800     = "1800",      "RRU 1800"
        B2100     = "2100",      "RRU 2100"
        B800_900  = "800_900",   "RRU 800/900"
        B1800_2100 = "1800_2100","RRU 1800/2100"

    class EmplacementRRUChoices(models.TextChoices):
        BAS_PIED_STRUCTURE = "BAS_PIED_STRUCTURE", "En bas au pied du structure"
        DERRIERE_ANTENNES  = "DERRIERE_ANTENNES",  "Derrière les antennes"
        CONTRE_PIED        = "CONTRE_PIED",        "Contre pied structure"
        CONTRE_SUPPORT_RRU = "CONTRE_SUPPORT_RRU", "Contre support RRU"

    class BandeCombinerChoices(models.TextChoices):
        B800       = "800",        "Combiner 800"
        B900       = "900",        "Combiner 900"
        B1800      = "1800",       "Combiner 1800"
        B2100      = "2100",       "Combiner 2100"
        HYBRIDE_800_900   = "HYBRIDE_800_900",   "Combiner Hybride 800/900"
        HYBRIDE_1800_2100 = "HYBRIDE_1800_2100", "Combiner Hybride 1800/2100"

    class EmplacementCombinerChoices(models.TextChoices):
        BAS_STRUCTURE_CDC       = "BAS_STRUCTURE_CDC",      "En bas du structure sur CDC"
        DERRIERE_ANTENNES       = "DERRIERE_ANTENNES",      "Derrière les antennes"
        CONTRE_PIED             = "CONTRE_PIED",            "Contre pied structure"
        CONTRE_SUPPORT_RRU      = "CONTRE_SUPPORT_RRU",     "Contre support RRU"
        CONTRE_SUPPORT_RRU_BAS  = "CONTRE_SUPPORT_RRU_BAS", "Contre support RRU en bas structure"

    class BandeTMAChoices(models.TextChoices):
        B800_900  = "800_900",   "TMA 800/900"
        B1800_2100 = "1800_2100","TMA 1800/2100"

    class SourceEnergieChoices(models.TextChoices):
        STEG           = "STEG",           "STEG"
        AUTRES         = "AUTRES",         "Autres"
        PHOTOVOLTAIQUE = "PHOTOVOLTAIQUE", "Photovoltaïque"
        SOUS_COMPTAGE  = "SOUS_COMPTAGE",  "Sous comptage"

    class TypePhaseChoices(models.TextChoices):
        MONOPHASE = "MONOPHASE", "Monophasé (1P)"
        TRIPHASE  = "TRIPHASE",  "Triphasé (3P)"

    class CalibreChoices(models.TextChoices):
        C2X10 = "2x10","2x10"; C2X16 = "2x16","2x16"; C2X20 = "2x20","2x20"
        C2X25 = "2x25","2x25"; C2X32 = "2x32","2x32"; C2X40 = "2x40","2x40"
        C2X50 = "2x50","2x50"; C2X63 = "2x63","2x63"; C2X80 = "2x80","2x80"
        C2X100 = "2x100","2x100"; C2X120 = "2x120","2x120"; C2X140 = "2x140","2x140"
        C2X160 = "2x160","2x160"; C2X180 = "2x180","2x180"; C2X200 = "2x200","2x200"
        C4X10 = "4x10","4x10"; C4X16 = "4x16","4x16"; C4X20 = "4x20","4x20"
        C4X25 = "4x25","4x25"; C4X32 = "4x32","4x32"; C4X40 = "4x40","4x40"
        C4X50 = "4x50","4x50"; C4X63 = "4x63","4x63"; C4X80 = "4x80","4x80"
        C4X100 = "4x100","4x100"; C4X120 = "4x120","4x120"; C4X140 = "4x140","4x140"
        C4X160 = "4x160","4x160"; C4X180 = "4x180","4x180"; C4X200 = "4x200","4x200"

    class TypeCabinetRadioChoices(models.TextChoices):
        APM30   = "APM30",   "APM 30"
        APM100  = "APM100",  "APM 100"
        TP48    = "TP48",    "TP 48"
        MTS9300 = "MTS9300", "MTS 9300"
        SSC02   = "SSC02",   "SSC02"
        RBS6601 = "RBS6601", "RBS6601"
        RBS6602 = "RBS6602", "RBS6602"
        RBS6102 = "RBS6102", "RBS6102"
        DBS9300 = "DBS9300", "DBS9300"

    class TypeSocleBTSChoices(models.TextChoices):
        BETON_ARME  = "BETON_ARME",  "Béton armé"
        BETON_HEA   = "BETON_HEA",   "Béton avec HEA"
        HEA         = "HEA",         "HEA"
        HEA_DIAGONALE = "HEA_DIAGONALE", "HEA en diagonale sur structure aérien"

    class EmplacementOperateurChoices(models.TextChoices):
        MEME_SUPPORT    = "MEME_SUPPORT",    "Même support équipement BTS TT"
        SUPPORT_SEPARE  = "SUPPORT_SEPARE",  "Support BTS séparé"

    class DestinationDisjoncteurChoices(models.TextChoices):
        BTS1          = "BTS1",          "BTS 1"
        BTS2          = "BTS2",          "BTS 2"
        BTS3          = "BTS3",          "BTS 3"
        TRANS         = "TRANS",         "Transformateur"
        PC            = "PC",            "PC"
        ECLAIRAGE     = "ECLAIRAGE",     "Éclairage"
        CLIMATISATION = "CLIMATISATION", "Climatisation"
        RESERVE       = "RESERVE",       "Réserve"
        TT            = "TT",            "Tunisie Télécom"
        OOREDOO       = "OOREDOO",       "Ooredoo Tunisie"
        ORANGE        = "ORANGE",        "Orange Tunisie"

    class EtatCoffretChoices(models.TextChoices):
        BON    = "BON",    "Bonne"
        MOYEN  = "MOYEN",  "Moyenne (Nécessite entretien)"
        MAUVAIS = "MAUVAIS","Mauvaise (Nécessite remplacement)"

    class SupportTGBTChoices(models.TextChoices):
        MONOTUBE_SOCLE = "MONOTUBE_SOCLE", "Monotube En Acier galvanisé sur socle"
        MONOTUBE_HEA   = "MONOTUBE_HEA",   "Monotube En Acier galvanisé sur HEA"
        FER_CARRE_SOCLE = "FER_CARRE_SOCLE","Structure en Fer Carré Galvanisé sur Socle"
        FER_CARRE_HEA  = "FER_CARRE_HEA",  "Structure en Fer Carré Galvanisé sur HEA"
        CONTRE_MUR     = "CONTRE_MUR",     "Contre le Mur"
        CONTRE_LEG     = "CONTRE_LEG",     "Contre Leg Pylone/Pylonet"

    # ── Champs communs ─────────────────────────────────────────────────────────

    site = models.ForeignKey(
        "SiteGSM", on_delete=models.CASCADE,
        related_name="equipements", verbose_name="Site associé"
    )
    type_equipement = models.CharField(
        max_length=30, choices=TypeEquipementChoices.choices,
        verbose_name="Type équipement"
    )
    etat = models.CharField(
        max_length=40, choices=EtatChoices.choices,
        verbose_name="État"
    )
    indoor_outdoor = models.CharField(
        max_length=30, choices=EmplacementChoices.choices,
        verbose_name="Emplacement"
    )
    marque = models.CharField(
        max_length=30, choices=MarqueChoices.choices,
        blank=True, verbose_name="Marque"
    )
    modele = models.CharField(max_length=100, blank=True, verbose_name="Modèle")
    numero_serie = models.CharField(max_length=100, blank=True, verbose_name="N° de série / chassis")
    nombre = models.PositiveIntegerField(null=True, blank=True, verbose_name="Nombre")
    date_installation = models.DateField(null=True, blank=True, verbose_name="Date d'installation")
    photo = models.ImageField(
        upload_to="equipements/%Y/%m/%d/", null=True, blank=True,
        verbose_name="Photo équipement"
    )

    # ── Champs RRU (visibles si type_equipement == RRU) ───────────────────────

    bande_rru = models.CharField(
        max_length=40, choices=BandeRRUChoices.choices,
        blank=True, verbose_name="Bande RRU"
    )
    emplacement_rru = models.CharField(
        max_length=40, choices=EmplacementRRUChoices.choices,
        blank=True, verbose_name="Emplacement RRU"
    )

    # ── Champs Combiner (visibles si type_equipement == COMBINER) ─────────────

    bande_combiner = models.CharField(
        max_length=40, choices=BandeCombinerChoices.choices,
        blank=True, verbose_name="Bande Combiner"
    )
    emplacement_combiner = models.CharField(
        max_length=40, choices=EmplacementCombinerChoices.choices,
        blank=True, verbose_name="Emplacement Combiner"
    )

    # ── Champs TMA (visibles si type_equipement == TMA) ───────────────────────

    bande_tma = models.CharField(
        max_length=40, choices=BandeTMAChoices.choices,
        blank=True, verbose_name="Bande TMA"
    )

    # ── Champs Batterie (visibles si type_equipement == BATTERIE) ─────────────

    nombre_batteries = models.PositiveIntegerField(
        null=True, blank=True, verbose_name="Nombre de batteries"
    )
    part_number = models.CharField(max_length=100, blank=True, verbose_name="Part Number")
    date_fabrication = models.DateField(null=True, blank=True, verbose_name="Date de fabrication")

    # ── Champs BTS (visibles si type_equipement == BTS) ───────────────────────

    nombre_bts = models.PositiveIntegerField(
        null=True, blank=True, verbose_name="Nombre de BTS"
    )
    type_cabinet_radio = models.CharField(
        max_length=40, choices=TypeCabinetRadioChoices.choices,
        blank=True, verbose_name="Type cabinet radio"
    )
    # Dimensions socle/support BTS
    largeur_socle = models.FloatField(null=True, blank=True, verbose_name="Largeur socle (cm)")
    longueur_socle = models.FloatField(null=True, blank=True, verbose_name="Longueur socle (cm)")
    hauteur_socle = models.FloatField(null=True, blank=True, verbose_name="Hauteur socle (cm)")
    type_socle_support_bts = models.CharField(
        max_length=40, choices=TypeSocleBTSChoices.choices,
        blank=True, verbose_name="Type socle/support BTS"
    )
    disponibilite_extension_bts = models.BooleanField(
        null=True, blank=True, verbose_name="Disponibilité espace extension BTS"
    )
    dimensions_espace_extension = models.CharField(
        max_length=150, blank=True, verbose_name="Dimensions espace disponible pour extension"
    )
    existence_abri_bts = models.BooleanField(
        null=True, blank=True, verbose_name="Existence abri BTS"
    )

    # ── Alimentation & Énergie (BTS + CABINET_RADIO) ─────────────────────────

    source_energie = models.CharField(
        max_length=30, choices=SourceEnergieChoices.choices,
        blank=True, verbose_name="Source énergie"
    )
    source_autre = models.CharField(
        max_length=120, blank=True,
        verbose_name="Source autre (préciser si source = Autres)"
    )
    # Disjoncteur source
    type_disjoncteur_source = models.CharField(
        max_length=15, choices=TypePhaseChoices.choices,
        blank=True, verbose_name="Type disjoncteur source"
    )
    calibre_disjoncteur_source = models.CharField(
        max_length=30, choices=CalibreChoices.choices,
        blank=True, verbose_name="Calibre disjoncteur source (A)"
    )
    section_bornier_source = models.CharField(
        max_length=30, blank=True, verbose_name="Section bornier source (mm²)"
    )
    # TGBT
    existence_tgbt = models.BooleanField(
        null=True, blank=True, verbose_name="Existence TGBT"
    )
    support_tgbt = models.CharField(
        max_length=30, choices=SupportTGBTChoices.choices,
        blank=True, verbose_name="Support TGBT"
    )
    nombre_disjoncteur = models.PositiveIntegerField(
        null=True, blank=True, verbose_name="Nombre de disjoncteurs TGBT"
    )
    # Disjoncteur principal TGBT
    type_disjoncteur_principal = models.CharField(
        max_length=15, choices=TypePhaseChoices.choices,
        blank=True, verbose_name="Type disjoncteur principal TGBT"
    )
    calibre_disjoncteur_principal = models.CharField(
        max_length=30, choices=CalibreChoices.choices,
        blank=True, verbose_name="Calibre disjoncteur principal (A)"
    )
    section_bornier_principal = models.CharField(
        max_length=30, blank=True, verbose_name="Section bornier principal (mm²)"
    )
    etat_coffret_tgbt = models.CharField(
        max_length=30, choices=EtatCoffretChoices.choices,
        blank=True, verbose_name="État coffret TGBT"
    )
    # Disjoncteur 01 TGBT
    type_disjoncteur_01 = models.CharField(
        max_length=15, choices=TypePhaseChoices.choices,
        blank=True, verbose_name="Type disjoncteur 01 TGBT"
    )
    calibre_disjoncteur_01 = models.CharField(
        max_length=30, choices=CalibreChoices.choices,
        blank=True, verbose_name="Calibre disjoncteur 01 (A)"
    )
    section_bornier_01 = models.CharField(
        max_length=30, blank=True, verbose_name="Section bornier 01 (mm²)"
    )
    destination_disjoncteur_01 = models.CharField(
        max_length=30, choices=DestinationDisjoncteurChoices.choices,
        blank=True, verbose_name="Destination disjoncteur 01"
    )
    # Disjoncteur 02 TGBT
    type_disjoncteur_02 = models.CharField(
        max_length=15, choices=TypePhaseChoices.choices,
        blank=True, verbose_name="Type disjoncteur 02 TGBT"
    )
    calibre_disjoncteur_02 = models.CharField(
        max_length=30, choices=CalibreChoices.choices,
        blank=True, verbose_name="Calibre disjoncteur 02 (A)"
    )
    section_bornier_02 = models.CharField(
        max_length=30, blank=True, verbose_name="Section bornier 02 (mm²)"
    )
    destination_disjoncteur_02 = models.CharField(
        max_length=30, choices=DestinationDisjoncteurChoices.choices,
        blank=True, verbose_name="Destination disjoncteur 02"
    )
    # Disjoncteur 03 TGBT
    type_disjoncteur_03 = models.CharField(
        max_length=15, choices=TypePhaseChoices.choices,
        blank=True, verbose_name="Type disjoncteur 03 TGBT"
    )
    calibre_disjoncteur_03 = models.CharField(
        max_length=30, choices=CalibreChoices.choices,
        blank=True, verbose_name="Calibre disjoncteur 03 (A)"
    )
    section_bornier_03 = models.CharField(
        max_length=30, blank=True, verbose_name="Section bornier 03 (mm²)"
    )
    destination_disjoncteur_03 = models.CharField(
        max_length=30, choices=DestinationDisjoncteurChoices.choices,
        blank=True, verbose_name="Destination disjoncteur 03"
    )
    # Photos TGBT / disjoncteurs
    photo_tgbt = models.ImageField(
        upload_to="equipements/tgbt/%Y/%m/%d/", null=True, blank=True,
        verbose_name="Photo TGBT"
    )
    photo_disjoncteur_principal = models.ImageField(
        upload_to="equipements/disjoncteurs/%Y/%m/%d/", null=True, blank=True,
        verbose_name="Photo disjoncteur principal"
    )

    # ── Équipement opérateur tiers (EQUIPEMENT_OOREDOO / EQUIPEMENT_ORANGE) ───

    emplacement_equipement_existant = models.CharField(
        max_length=40, choices=EmplacementOperateurChoices.choices,
        blank=True, verbose_name="Emplacement équipement existant opérateur"
    )
    nombre_equipement_existant = models.PositiveIntegerField(
        null=True, blank=True,
        verbose_name="Nombre d'équipements existants 2ème opérateur"
    )
    type_support_bts_operateur = models.CharField(
        max_length=40, choices=TypeSocleBTSChoices.choices,
        blank=True, verbose_name="Type support BTS opérateur"
    )
    dimensions_support_operateur = models.CharField(
        max_length=150, blank=True,
        verbose_name="Dimensions support opérateur"
    )

    # ── Validation conditionnelle (même logique que SiteGSM) ─────────────────

    def clean(self):
        super().clean()

        TYPE = self.TypeEquipementChoices

        # RRU : bande et emplacement obligatoires
        if self.type_equipement == TYPE.RRU:
            if not self.bande_rru:
                raise ValidationError({"bande_rru": "La bande RRU est obligatoire pour un RRU."})
            if not self.emplacement_rru:
                raise ValidationError({"emplacement_rru": "L'emplacement RRU est obligatoire."})
        else:
            # Reset des champs RRU si type != RRU
            if self.bande_rru:
                raise ValidationError({"bande_rru": "La bande RRU ne s'applique qu'aux RRU."})
            if self.emplacement_rru:
                raise ValidationError({"emplacement_rru": "L'emplacement RRU ne s'applique qu'aux RRU."})

        # Combiner : emplacement obligatoire
        if self.type_equipement == TYPE.COMBINER:
            if not self.emplacement_combiner:
                raise ValidationError({"emplacement_combiner": "L'emplacement combiner est obligatoire."})
        else:
            if self.emplacement_combiner or self.bande_combiner:
                raise ValidationError({
                    "emplacement_combiner": "Les champs combiner ne s'appliquent qu'aux combiners."
                })

        # TMA
        if self.type_equipement != TYPE.TMA and self.bande_tma:
            raise ValidationError({"bande_tma": "La bande TMA ne s'applique qu'aux TMA."})

        # Batterie
        batterie_fields = [self.nombre_batteries, self.part_number, self.date_fabrication]
        if self.type_equipement != TYPE.BATTERIE:
            if any(v not in [None, ""] for v in batterie_fields):
                raise ValidationError({
                    "nombre_batteries": "Les champs batterie ne s'appliquent qu'aux batteries."
                })

        # BTS : champs spécifiques
        bts_specific = [
            self.nombre_bts, self.type_cabinet_radio,
            self.largeur_socle, self.longueur_socle, self.hauteur_socle,
            self.type_socle_support_bts, self.disponibilite_extension_bts,
            self.existence_abri_bts,
        ]
        if self.type_equipement != TYPE.BTS:
            if any(v not in [None, ""] for v in bts_specific):
                raise ValidationError({
                    "nombre_bts": "Les champs BTS ne s'appliquent qu'aux BTS / Node B."
                })

        # Extension BTS : dimensions obligatoires si dispo = True
        if self.disponibilite_extension_bts is True and not self.dimensions_espace_extension:
            raise ValidationError({
                "dimensions_espace_extension":
                "Les dimensions de l'espace d'extension sont obligatoires."
            })
        if self.disponibilite_extension_bts is False and self.dimensions_espace_extension:
            raise ValidationError({
                "dimensions_espace_extension":
                "Dimensions espace extension doit être vide si disponibilité = Non."
            })

        # Source autre : précision obligatoire si source = AUTRES
        if self.source_energie == self.SourceEnergieChoices.AUTRES and not self.source_autre:
            raise ValidationError({"source_autre": "Précisez la source d'énergie."})
        if self.source_energie != self.SourceEnergieChoices.AUTRES and self.source_autre:
            raise ValidationError({"source_autre": "Source autre uniquement si source = Autres."})

        # TGBT : champs conditionnels
        tgbt_fields = [
            self.support_tgbt, self.nombre_disjoncteur,
            self.type_disjoncteur_principal, self.calibre_disjoncteur_principal,
            self.section_bornier_principal, self.etat_coffret_tgbt,
            self.type_disjoncteur_01, self.calibre_disjoncteur_01,
            self.destination_disjoncteur_01,
            self.type_disjoncteur_02, self.calibre_disjoncteur_02,
            self.destination_disjoncteur_02,
            self.type_disjoncteur_03, self.calibre_disjoncteur_03,
            self.destination_disjoncteur_03,
        ]
        if self.existence_tgbt is False:
            if any(v not in [None, ""] for v in tgbt_fields):
                raise ValidationError({
                    "existence_tgbt":
                    "Les champs TGBT doivent être vides si existence TGBT = Non."
                })

        # Opérateur tiers
        tiers_fields = [
            self.emplacement_equipement_existant,
            self.nombre_equipement_existant,
            self.type_support_bts_operateur,
            self.dimensions_support_operateur,
        ]
        tiers_types = {TYPE.EQUIPEMENT_OOREDOO, TYPE.EQUIPEMENT_ORANGE}
        if self.type_equipement not in tiers_types:
            if any(v not in [None, ""] for v in tiers_fields):
                raise ValidationError({
                    "emplacement_equipement_existant":
                    "Les champs opérateur tiers ne s'appliquent qu'aux équipements Ooredoo/Orange."
                })

    def save(self, *args, **kwargs):
        self.full_clean()
        return super().save(*args, **kwargs)

    class Meta:
        verbose_name = "Équipement"
        verbose_name_plural = "Équipements"

    def __str__(self):
        return f"{self.type_equipement} - {self.site.code}"


class ActivityLog(models.Model):

    ACTION_CHOICES = [
        ("CREATE", "CREATE"),
        ("UPDATE", "UPDATE"),
        ("DELETE", "DELETE"),
        ("LOGIN", "LOGIN"),
        ("LOGOUT", "LOGOUT"),
        ("Rectif_CREATED", "Rectif_CREATED"),
        ("Rectif_CLOSED", "Rectif_CLOSED"),
        ("EQUIPEMENT_DEFECTUEUX", "EQUIPEMENT_DEFECTUEUX"),
    ]

    SEVERITY_CHOICES = [
        ("info", "Info"),
        ("warning", "Warning"),
        ("critical", "Critical"),
        ("success", "Success"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="activity_logs",
    )

    action = models.CharField(max_length=40, choices=ACTION_CHOICES)

    model = models.CharField(max_length=50, blank=True, default="")

    form_name = models.CharField(max_length=100, blank=True, default="")

    timestamp = models.DateTimeField(default=timezone.now)

    content_type = models.ForeignKey(
        ContentType,
        null=True,
        blank=True,
        on_delete=models.SET_NULL
    )

    object_id = models.CharField(max_length=64, null=True, blank=True)

    content_object = GenericForeignKey("content_type", "object_id")

    description = models.TextField(blank=True, default="")

    severity = models.CharField(
        max_length=20,
        choices=SEVERITY_CHOICES,
        default="info"
    )

    ip_address = models.GenericIPAddressField(null=True, blank=True)

    user_agent = models.TextField(blank=True, default="")

    before = models.JSONField(null=True, blank=True)

    after = models.JSONField(null=True, blank=True)

    changed_fields = models.JSONField(default=list, blank=True)

    filled_fields_count = models.IntegerField(default=0)

    total_fields_count = models.IntegerField(default=0)

    completion_rate = models.FloatField(default=0)

    duration_seconds = models.IntegerField(null=True, blank=True)

    class Meta:
        ordering = ["-timestamp"]
        verbose_name = "Activity Log"
        verbose_name_plural = "Activity Logs"

    def __str__(self):
        who = self.user.email if self.user else "Anonymous"
        target = (
            f"{self.content_type}:{self.object_id}"
            if self.content_type else "-"
        )
        return f"[{self.timestamp}] {who} {self.action} {target}"

class Rectif(models.Model):
    class Statut(models.TextChoices):
        A_FAIRE = "A_FAIRE", "À faire"
        EN_COURS = "EN_COURS", "En cours"
        TERMINE = "TERMINE", "Terminé"
        ANNULE = "ANNULE", "Annulé"

    class Priorite(models.TextChoices):
        BASSE = "BASSE", "Basse"
        MOYENNE = "MOYENNE", "Moyenne"
        HAUTE = "HAUTE", "Haute"
        CRITIQUE = "CRITIQUE", "Critique"

    class TypeRectif(models.TextChoices):
        UPDATE_SITE = "UPDATE_SITE", "Mise à jour site"
        MAINTENANCE = "MAINTENANCE", "Maintenance"
        PANNE = "PANNE", "Panne"
        CONTROLE = "CONTROLE", "Contrôle terrain"
        PROBLEME_VOISINAGE = "PROBLEME_VOISINAGE", "Problème voisinage"
        AUTRE = "AUTRE", "Autre"

    site = models.ForeignKey(
        "SiteGSM",
        on_delete=models.CASCADE,
        related_name="rectifs",
        verbose_name="Site concerné"
    )

    equipement = models.ForeignKey(
        "Equipement",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rectifs",
        verbose_name="Équipement concerné"
    )

    titre = models.CharField(max_length=150)
    description = models.TextField(blank=True)

    type_rectif = models.CharField(
        max_length=40,
        choices=TypeRectif.choices,
        default=TypeRectif.UPDATE_SITE
    )

    statut = models.CharField(
        max_length=40,
        choices=Statut.choices,
        default=Statut.A_FAIRE
    )

    priorite = models.CharField(
        max_length=40,
        choices=Priorite.choices,
        default=Priorite.MOYENNE
    )

    assignee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="rectifs_assignees",
        verbose_name="Technicien affecté"
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="rectifs_creees",
        verbose_name="Créé par"
    )

    date_affectation = models.DateTimeField(auto_now_add=True)
    date_prevue = models.DateTimeField(null=True, blank=True)
    date_debut = models.DateTimeField(null=True, blank=True)
    date_cloture = models.DateTimeField(null=True, blank=True)

    photo_avant = models.ImageField(upload_to="rectifs/avant/", null=True, blank=True)
    photo_apres = models.ImageField(upload_to="rectifs/apres/", null=True, blank=True)
    commentaire_technicien = models.TextField(blank=True)

    class Meta:
        verbose_name = "Rectif"
        verbose_name_plural = "Rectifs"
        ordering = ["-date_affectation"]

    def __str__(self):
        return f"{self.titre} - {self.site.code} - {self.statut}"


class Message(models.Model):
    expediteur = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="messages_envoyes"
    )

    destinataire = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="messages_recus"
    )

    groupe = models.ForeignKey(
        "ConversationGroup",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="messages",
        verbose_name="Groupe de discussion"
)

    contenu = models.TextField()

    site = models.ForeignKey(
        "SiteGSM",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="messages"
    )

    rectif = models.ForeignKey(
        "Rectif",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="messages"
    )

    lu = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.expediteur} → {self.destinataire}"

class Notification(models.Model):
    class TypeNotification(models.TextChoices):
        RECTIF_ASSIGNEE = "RECTIF_ASSIGNEE", "Rectif assignée"
        MESSAGE_RECU = "MESSAGE_RECU", "Message reçu"
        GROUPE_MESSAGE = "GROUPE_MESSAGE", "Message groupe"
        RECTIF_UPDATED = "RECTIF_UPDATED", "Rectif mise à jour"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    type_notification = models.CharField(
        max_length=40,
        choices=TypeNotification.choices
    )

    titre = models.CharField(max_length=180)
    message = models.TextField(blank=True)

    rectif = models.ForeignKey(
        "Rectif",
        null=True,
        blank=True,
        on_delete=models.CASCADE
    )

    site = models.ForeignKey(
        "SiteGSM",
        null=True,
        blank=True,
        on_delete=models.CASCADE
    )

    lu = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

class ConversationGroup(models.Model):
    nom = models.CharField(max_length=150)
    membres = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        related_name="groupes_messagerie"
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="groupes_crees"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.nom