from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsAdminOrOwnerSite(BasePermission):
    '''
    ADMIN: accès total.
    TECHNICIEN: seulement ses sites + objets liés à ses sites.
    '''
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)
    
    def has_object_permission(self, request, view, obj):
        user = request.user

        if getattr(user, 'is_superuser', False) or getattr(user, 'role', None) == 'ADMIN':
            return True

        # Cas SiteGSM
        if hasattr(obj, 'created_by'):
            return obj.created_by_id == user.id

        # Cas Equipement / Structure
        if hasattr(obj, 'site') and obj.site_id:
            return obj.site.created_by_id == user.id

        return False
