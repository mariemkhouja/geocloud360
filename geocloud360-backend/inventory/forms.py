from django import forms
from .models import SiteGSM


ARRONDISSEMENT_TO_GOUVERNORATS = {
    "ARR1": [("Bizerte", "Bizerte"), ("Béja", "Béja"), ("Jendouba", "Jendouba"), ("Le Kef", "Le Kef")],
    "ARR2": [("Tunis", "Tunis"), ("Ariana", "Ariana"), ("Ben Arous", "Ben Arous"), ("Zaghouan", "Zaghouan"), ("La Manouba", "La Manouba"), ("Nabeul", "Nabeul")],
    "ARR3": [("Siliana", "Siliana"), ("Sousse", "Sousse"), ("Kasserine", "Kasserine"), ("Kairouan", "Kairouan"), ("Monastir", "Monastir"), ("Mahdia", "Mahdia")],
    "ARR4": [("Sidi Bouzid", "Sidi Bouzid"), ("Sfax", "Sfax"), ("Tozeur", "Tozeur"), ("Gafsa", "Gafsa")],
    "ARR5": [("Tataouine", "Tataouine"), ("Gabès", "Gabès"), ("Kébili", "Kébili"), ("Médenine", "Médenine")],
}


class SiteGSMAdminForm(forms.ModelForm):
    class Meta:
        model = SiteGSM
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        self.fields["gouvernorat"].choices = [("", "---------")]

        zone = None

        if "zone_gouvernementale" in self.data:
            zone = self.data.get("zone_gouvernementale")

        elif self.instance and self.instance.pk:
            zone = self.instance.zone_gouvernementale

        if zone and zone in ARRONDISSEMENT_TO_GOUVERNORATS:
            self.fields["gouvernorat"].choices = [("", "---------")] + ARRONDISSEMENT_TO_GOUVERNORATS[zone]