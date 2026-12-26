from rest_framework.permissions import BasePermission

from .models import Consultant


def get_consultant(user):
    try:
        return user.consultant_profile
    except (AttributeError, Consultant.DoesNotExist):
        return None


class IsCRMMember(BasePermission):
    def has_permission(self, request, view):
        profile = get_consultant(request.user)
        return bool(
            request.user
            and request.user.is_authenticated
            and profile
            and profile.active
            and profile.organization_id
        )


class CanUseLeadWorkflow(IsCRMMember):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        profile = get_consultant(request.user)
        action = getattr(view, "action", "")
        if action in {"assign"}:
            return profile.role in {Consultant.Role.ADMIN, Consultant.Role.SALES_MANAGER}
        if action in {"destroy", "archive"}:
            return profile.role == Consultant.Role.ADMIN
        return profile.role in {
            Consultant.Role.ADMIN,
            Consultant.Role.SALES_MANAGER,
            Consultant.Role.SALES_EXECUTIVE,
        }
