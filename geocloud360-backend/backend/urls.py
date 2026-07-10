from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse
from inventory.views import AnalyzeImageAPIView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from inventory.views import (
    DashboardAPIView,
    ActivityFeedAPIView,
    SiteDetailsAPIView,
    SiteGSMViewSet,
    EquipementViewSet,
    
    RectifViewSet,
    FormChoicesAPIView,
    UserMiniViewSet,
    MessageViewSet,
    NotificationViewSet,
    ConversationGroupViewSet,
    RegisterAPIView,
    EmailTokenObtainPairView,
    ForgotPasswordAPIView,
    TechnicianHeartbeatAPIView,
    TechnicienLiveListAPIView,
)


def home(request):
    return HttpResponse("Backend GeoCloud360 is running")


router = DefaultRouter()
router.register(r"sites", SiteGSMViewSet, basename="sites")
router.register(r"equipements", EquipementViewSet, basename="equipements")
router.register(r"rectifs", RectifViewSet, basename="rectifs")
router.register(r"messages", MessageViewSet, basename="messages")
router.register(r"users", UserMiniViewSet, basename="users")
router.register(r"notifications", NotificationViewSet, basename="notifications")
router.register(r"groups", ConversationGroupViewSet, basename="groups")
urlpatterns = [
    path("", home, name="home"),
    path("admin/", admin.site.urls),
    path("api/", include(router.urls)),
    path("api/analyze-image/", AnalyzeImageAPIView.as_view(), name="analyze-image"),
    path("api/dashboard/", DashboardAPIView.as_view(), name="dashboard"),
    path("api/activity-feed/", ActivityFeedAPIView.as_view(), name="activity-feed"),
    path("api/sites/<int:pk>/details/", SiteDetailsAPIView.as_view(), name="site-details"),
    path("api/techniciens/heartbeat/", TechnicianHeartbeatAPIView.as_view(), name="techniciens-heartbeat"),
    path("api/techniciens/live/", TechnicienLiveListAPIView.as_view(), name="techniciens-live"),

    path("api/form-choices/", FormChoicesAPIView.as_view(), name="form-choices"),
    path("api/auth/register/", RegisterAPIView.as_view(), name="register"),
    path("api/auth/login/", EmailTokenObtainPairView.as_view(), name="login"),
    path("api/auth/forgot-password/", ForgotPasswordAPIView.as_view(), name="forgot-password"),

    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),

    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)