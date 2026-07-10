import django_filters
from .models import SiteGSM

class SiteFilter(django_filters.FilterSet):
    class Meta:
        model = SiteGSM
        fields = ['gouvernorat', 'type_installation']