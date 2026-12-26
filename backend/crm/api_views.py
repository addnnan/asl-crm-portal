from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Campaign, Consultant, Lead, LeadSource, PipelineStage, TourPackage
from .permissions import CanUseLeadWorkflow, IsCRMMember, get_consultant
from .serializers import (
    CRMUserSerializer,
    LeadActivitySerializer,
    LeadApiSerializer,
    SourceSerializer,
    StageSerializer,
)
from .services import (
    archive_lead,
    assign_lead,
    change_lead_stage,
    log_lead_activity,
    update_lead,
)


def _set_refresh_cookie(response, token):
    lifetime = settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]
    response.set_cookie(
        settings.JWT_REFRESH_COOKIE_NAME,
        str(token),
        max_age=int(lifetime.total_seconds()),
        httponly=True,
        secure=settings.JWT_REFRESH_COOKIE_SECURE,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
        path=settings.JWT_REFRESH_COOKIE_PATH,
    )


def _crm_user_response(user):
    profile = get_consultant(user)
    if not user.is_active or not profile or not profile.active:
        raise PermissionDenied("This account does not have an active CRM profile.")
    return CRMUserSerializer(profile).data


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CSRFCookieView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    class LoginSerializer(serializers.Serializer):
        email = serializers.EmailField()
        password = serializers.CharField(write_only=True, trim_whitespace=False)

    def post(self, request):
        serializer = self.LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip()
        password = serializer.validated_data["password"]
        User = get_user_model()
        matches = User.objects.filter(email__iexact=email)
        if matches.count() != 1:
            raise ValidationError({"detail": "Invalid email or password."})
        user = authenticate(
            request,
            username=matches.get().get_username(),
            password=password,
        )
        if not user or not user.is_active:
            raise ValidationError({"detail": "Invalid email or password."})
        profile = get_consultant(user)
        if not profile or not profile.active:
            raise ValidationError({"detail": "This account has no active CRM profile."})

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "access": str(refresh.access_token),
                "user": _crm_user_response(user),
            }
        )
        _set_refresh_cookie(response, refresh)
        return response


@method_decorator(csrf_protect, name="dispatch")
class RefreshView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            raise PermissionDenied("Refresh session is missing or expired.")
        try:
            refresh = RefreshToken(raw_refresh)
            user = get_user_model().objects.get(pk=refresh["user_id"])
        except (TokenError, get_user_model().DoesNotExist, KeyError) as exc:
            raise PermissionDenied("Refresh session is invalid or expired.") from exc
        if not user.is_active:
            raise PermissionDenied("This account is inactive.")
        _crm_user_response(user)
        refresh.blacklist()
        replacement = RefreshToken.for_user(user)
        response = Response(
            {
                "access": str(replacement.access_token),
                "user": _crm_user_response(user),
            }
        )
        _set_refresh_cookie(response, replacement)
        return response


@method_decorator(csrf_protect, name="dispatch")
class LogoutView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if raw_refresh:
            try:
                RefreshToken(raw_refresh).blacklist()
            except TokenError:
                pass
        response = Response(status=status.HTTP_204_NO_CONTENT)
        response.delete_cookie(
            settings.JWT_REFRESH_COOKIE_NAME,
            path=settings.JWT_REFRESH_COOKIE_PATH,
            samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
        )
        return response


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated, IsCRMMember]

    def get(self, request):
        return Response(_crm_user_response(request.user))


class LeadOptionsView(APIView):
    permission_classes = [IsAuthenticated, IsCRMMember]

    def get(self, request):
        profile = get_consultant(request.user)
        organization = profile.organization
        assignees = Consultant.objects.filter(
            organization=organization,
            active=True,
            role=Consultant.Role.SALES_EXECUTIVE,
            user__is_active=True,
        ).select_related("user")
        if profile.role == Consultant.Role.SALES_EXECUTIVE:
            assignees = assignees.filter(pk=profile.pk)
        return Response(
            {
                "sources": SourceSerializer(
                    LeadSource.objects.filter(organization=organization, enabled=True),
                    many=True,
                ).data,
                "stages": StageSerializer(
                    PipelineStage.objects.filter(organization=organization, enabled=True),
                    many=True,
                ).data,
                "campaigns": [
                    {
                        "id": str(campaign.pk),
                        "name": campaign.name,
                        "source": campaign.source.label,
                    }
                    for campaign in Campaign.objects.filter(
                        organization=organization,
                    ).select_related("source")
                ],
                "packages": list(
                    TourPackage.objects.filter(
                        organization=organization,
                        active=True,
                    ).values("id", "title")
                ),
                "assignees": CRMUserSerializer(assignees, many=True).data,
            }
        )


class LeadViewSet(viewsets.ModelViewSet):
    serializer_class = LeadApiSerializer
    permission_classes = [IsAuthenticated, CanUseLeadWorkflow]

    def get_queryset(self):
        profile = get_consultant(self.request.user)
        queryset = Lead.objects.filter(
            organization=profile.organization,
            is_archived=False,
        ).select_related(
            "organization",
            "source",
            "stage",
            "customer",
            "assigned_to",
            "campaign",
            "package",
        ).prefetch_related("activities__actor")
        if profile.role == Consultant.Role.SALES_EXECUTIVE:
            queryset = queryset.filter(assigned_to=profile)
        return queryset.order_by("-created_at", "-pk")

    def perform_destroy(self, instance):
        archive_lead(
            organization=get_consultant(self.request.user).organization,
            lead_id=instance.pk,
            actor=self.request.user,
        )

    @action(detail=True, methods=["post"])
    def assign(self, request, pk=None):
        if "assignedToId" not in request.data:
            raise ValidationError({"assignedToId": "This field is required; use null to unassign."})
        profile = get_consultant(request.user)
        assigned_id = request.data["assignedToId"]
        assignee = None
        if assigned_id is not None:
            try:
                assignee = Consultant.objects.get(
                    pk=assigned_id,
                    organization=profile.organization,
                    active=True,
                    role=Consultant.Role.SALES_EXECUTIVE,
                    user__is_active=True,
                )
            except (Consultant.DoesNotExist, ValueError) as exc:
                raise ValidationError(
                    {"assignedToId": "Choose an active executive in your organization."}
                ) from exc
        lead = assign_lead(
            organization=profile.organization,
            lead_id=pk,
            actor=request.user,
            assigned_to=assignee,
        )
        return Response(self.get_serializer(lead).data)

    @action(detail=True, methods=["post"])
    def stage(self, request, pk=None):
        key = request.data.get("status")
        if not isinstance(key, str):
            raise ValidationError({"status": "A stage key is required."})
        profile = get_consultant(request.user)
        try:
            stage = PipelineStage.objects.get(
                organization=profile.organization,
                key=key,
                enabled=True,
            )
        except PipelineStage.DoesNotExist as exc:
            raise ValidationError({"status": "Choose an enabled stage in your organization."}) from exc
        lead = change_lead_stage(
            organization=profile.organization,
            lead_id=pk,
            actor=request.user,
            stage=stage,
        )
        return Response(self.get_serializer(lead).data)

    @action(detail=True, methods=["post"])
    def activities(self, request, pk=None):
        payload = ActivityInputSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        profile = get_consultant(request.user)
        try:
            activity = log_lead_activity(
                organization=profile.organization,
                lead_id=pk,
                actor=request.user,
                kind=payload.validated_data["type"],
                title=payload.validated_data["title"],
                description=payload.validated_data["description"],
            )
        except ValueError as exc:
            raise ValidationError({"detail": str(exc)}) from exc
        return Response(LeadActivitySerializer(activity).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="follow-up")
    def follow_up(self, request, pk=None):
        payload = FollowUpInputSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        profile = get_consultant(request.user)
        lead = update_lead(
            organization=profile.organization,
            lead_id=pk,
            actor=request.user,
            updates={"follow_up_date": payload.validated_data["followUpDate"]},
        )
        return Response(self.get_serializer(lead).data)

    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        profile = get_consultant(request.user)
        archive_lead(
            organization=profile.organization,
            lead_id=pk,
            actor=request.user,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ActivityInputSerializer(serializers.Serializer):
    type = serializers.ChoiceField(choices=["note", "call", "email", "whatsapp", "meeting"])
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(required=False, allow_blank=True, default="")


class FollowUpInputSerializer(serializers.Serializer):
    followUpDate = serializers.DateTimeField(allow_null=True)
