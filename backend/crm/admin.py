from django import forms
from django.contrib import admin, messages
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import UserChangeForm, UserCreationForm
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.template.response import TemplateResponse

from .models import (
    Activity,
    Booking,
    Campaign,
    Consultant,
    Customer,
    Deal,
    Hotel,
    Invoice,
    InvoiceLine,
    Itinerary,
    ItineraryDay,
    Lead,
    LeadSource,
    Organization,
    Payment,
    PipelineStage,
    Quotation,
    Supplier,
    Task,
    TourPackage,
    Voucher,
)
from .permissions import get_consultant
from .services import (
    archive_lead,
    assign_lead,
    change_lead_stage,
    ensure_organization_defaults,
    save_admin_lead,
)

User = get_user_model()


def _organization_for(request):
    profile = get_consultant(request.user)
    return profile.organization if profile else None


def _is_active_crm_admin(request):
    if request.user.is_superuser:
        return True
    profile = get_consultant(request.user)
    return bool(
        profile
        and profile.active
        and profile.role == Consultant.Role.ADMIN
        and request.user.is_active
        and request.user.is_staff
    )


def _can_manage_crm_user(request, user_obj=None):
    if not _is_active_crm_admin(request):
        return False
    if request.user.is_superuser:
        return True
    if user_obj is None:
        return True
    profile = get_consultant(request.user)
    return bool(
        not user_obj.is_superuser
        and Consultant.objects.filter(
            user=user_obj,
            organization=profile.organization,
        ).exists()
    )


class OrganizationScopedAdmin(admin.ModelAdmin):
    def get_queryset(self, request):
        organization = _organization_for(request)
        if organization is None:
            return super().get_queryset(request).none()
        return super().get_queryset(request).filter(organization=organization)

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        organization = _organization_for(request)
        related_model = db_field.remote_field.model
        if organization is None:
            kwargs["queryset"] = related_model.objects.none()
        elif related_model is Organization:
            queryset = Organization.objects.filter(pk=organization.pk)
            if kwargs.get("queryset") is not None:
                queryset = queryset.filter(pk__in=kwargs["queryset"].values("pk"))
            kwargs["queryset"] = queryset
        elif any(field.name == "organization" for field in related_model._meta.fields):
            queryset = related_model.objects.filter(organization=organization)
            if kwargs.get("queryset") is not None:
                queryset = queryset.filter(pk__in=kwargs["queryset"].values("pk"))
            kwargs["queryset"] = queryset
        return super().formfield_for_foreignkey(db_field, request, **kwargs)


class OrganizationAdmin(admin.ModelAdmin):
    list_display = ["name", "created_at"]
    readonly_fields = ["id", "created_at", "updated_at"]

    def has_module_permission(self, request):
        return request.user.is_superuser

    def has_view_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_add_permission(self, request):
        return request.user.is_superuser

    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser

    def has_delete_permission(self, request, obj=None):
        return False

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        ensure_organization_defaults(organization=obj)


class ConsultantInline(admin.StackedInline):
    model = Consultant
    fields = [
        "organization",
        "role",
        "name",
        "email",
        "phone",
        "department",
        "active",
        "monthly_target",
    ]
    extra = 1
    min_num = 1
    max_num = 1
    validate_min = True
    can_delete = False

    def has_view_permission(self, request, obj=None):
        return _can_manage_crm_user(request, obj)

    def has_add_permission(self, request, obj=None):
        return _can_manage_crm_user(request, obj)

    def has_change_permission(self, request, obj=None):
        return _can_manage_crm_user(request, obj)

    def has_delete_permission(self, request, obj=None):
        return False

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        organization = _organization_for(request)
        if db_field.name == "organization":
            if organization:
                kwargs["queryset"] = Organization.objects.filter(pk=organization.pk)
            elif request.user.is_superuser:
                kwargs["queryset"] = Organization.objects.all()
            else:
                kwargs["queryset"] = Organization.objects.none()
        return super().formfield_for_foreignkey(db_field, request, **kwargs)


class CRMUserCreationForm(UserCreationForm):
    email = forms.EmailField(required=True)

    class Meta(UserCreationForm.Meta):
        model = User
        fields = ("username", "email")

    def clean_email(self):
        email = self.cleaned_data["email"].strip()
        if User.objects.filter(email__iexact=email).exists():
            raise forms.ValidationError("A user with this email already exists.")
        return email


class CRMUserChangeForm(UserChangeForm):
    email = forms.EmailField(required=True)

    class Meta(UserChangeForm.Meta):
        model = User
        fields = "__all__"

    def clean_email(self):
        email = self.cleaned_data["email"].strip()
        if User.objects.filter(email__iexact=email).exclude(pk=self.instance.pk).exists():
            raise forms.ValidationError("A user with this email already exists.")
        return email


class CRMUserAdmin(UserAdmin):
    add_form = CRMUserCreationForm
    form = CRMUserChangeForm
    inlines = [ConsultantInline]
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("username", "email", "password1", "password2"),
            },
        ),
    )
    list_display = ["username", "email", "is_active", "is_staff"]

    def get_queryset(self, request):
        organization = _organization_for(request)
        if organization is None:
            queryset = super().get_queryset(request)
            return queryset.filter(is_superuser=True) if request.user.is_superuser else queryset.none()
        return super().get_queryset(request).filter(
            consultant_profile__organization=organization,
        )

    def has_module_permission(self, request):
        return _can_manage_crm_user(request)

    def has_add_permission(self, request):
        return self.has_module_permission(request)

    def has_change_permission(self, request, obj=None):
        return _can_manage_crm_user(request, obj)

    def get_fieldsets(self, request, obj=None):
        if request.user.is_superuser or obj is None:
            return super().get_fieldsets(request, obj)
        return (
            (None, {"fields": ("username", "email", "first_name", "last_name")}),
            ("Status", {"fields": ("is_active",)}),
        )

    def has_delete_permission(self, request, obj=None):
        return False

    def save_formset(self, request, form, formset, change):
        super().save_formset(request, form, formset, change)
        for profile in Consultant.objects.filter(user=form.instance):
            if profile.email != form.instance.email:
                profile.email = form.instance.email
                profile.save(update_fields=["email", "updated_at"])
            should_have_admin = form.instance.is_superuser or (
                profile.role == Consultant.Role.ADMIN and profile.active
            )
            if form.instance.is_staff != should_have_admin:
                form.instance.is_staff = should_have_admin
                form.instance.save(update_fields=["is_staff"])


class LeadActivityInline(admin.TabularInline):
    model = Activity
    fields = ["created_at", "kind", "title", "description", "actor"]
    readonly_fields = fields
    extra = 0
    can_delete = False
    ordering = ["-created_at"]

    def has_add_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return False


class AssignLeadsForm(forms.Form):
    assignee = forms.ModelChoiceField(
        queryset=Consultant.objects.none(),
        label="Active executive",
    )

    def __init__(self, *args, organization, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["assignee"].queryset = Consultant.objects.filter(
            organization=organization,
            active=True,
            role=Consultant.Role.SALES_EXECUTIVE,
            user__is_active=True,
        ).select_related("user")


@admin.register(Lead)
class LeadAdmin(OrganizationScopedAdmin):
    list_display = [
        "lead_number",
        "name",
        "destination",
        "stage",
        "source",
        "assigned_to",
        "follow_up_date",
        "is_archived",
    ]
    list_filter = ["stage", "source", "priority", "is_archived"]
    search_fields = ["name", "phone", "email", "destination", "external_id"]
    readonly_fields = ["id", "lead_number", "created_at", "updated_at", "last_contacted_at"]
    inlines = [LeadActivityInline]
    actions = ["assign_selected_to_executive", "mark_selected_contacted", "archive_selected"]

    def has_module_permission(self, request):
        return _is_active_crm_admin(request)

    def has_view_permission(self, request, obj=None):
        if not self.has_module_permission(request):
            return False
        organization = _organization_for(request)
        return obj is None or request.user.is_superuser or bool(
            organization and obj.organization_id == organization.pk
        )

    def has_add_permission(self, request):
        return self.has_module_permission(request)

    def has_change_permission(self, request, obj=None):
        return self.has_view_permission(request, obj)

    def get_queryset(self, request):
        queryset = super().get_queryset(request).select_related(
            "organization",
            "source",
            "stage",
            "assigned_to",
            "campaign",
            "package",
        )
        profile = get_consultant(request.user)
        if profile and profile.role == Consultant.Role.SALES_EXECUTIVE:
            queryset = queryset.filter(assigned_to=profile)
        return queryset

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        organization = _organization_for(request)
        if db_field.name == "organization":
            kwargs["queryset"] = (
                Organization.objects.filter(pk=organization.pk)
                if organization
                else Organization.objects.none()
            )
            kwargs["widget"] = forms.HiddenInput
            kwargs["initial"] = organization.pk if organization else None
        elif db_field.name == "assigned_to":
            kwargs["queryset"] = Consultant.objects.filter(
                organization=organization,
                active=True,
                role=Consultant.Role.SALES_EXECUTIVE,
                user__is_active=True,
            )
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    def has_delete_permission(self, request, obj=None):
        return False

    def get_actions(self, request):
        actions = super().get_actions(request)
        profile = get_consultant(request.user)
        actions.pop("delete_selected", None)
        if not profile or profile.role not in {Consultant.Role.ADMIN, Consultant.Role.SALES_MANAGER}:
            actions.pop("assign_selected_to_executive", None)
        if not profile or profile.role != Consultant.Role.ADMIN:
            actions.pop("archive_selected", None)
        return actions

    def save_model(self, request, obj, form, change):
        profile = get_consultant(request.user)
        if profile is None:
            raise PermissionDenied("A CRM organization profile is required.")
        if not change:
            obj.organization = profile.organization
        elif obj.organization_id != profile.organization_id:
            raise PermissionDenied("Leads cannot be moved between organizations.")
        save_admin_lead(lead=obj, actor=request.user)

    @admin.action(description="Assign selected leads to an active executive")
    def assign_selected_to_executive(self, request, queryset):
        profile = get_consultant(request.user)
        if not profile or profile.role not in {Consultant.Role.ADMIN, Consultant.Role.SALES_MANAGER}:
            raise PermissionDenied("Only organization admins and managers can assign leads.")
        selected_ids = list(queryset.values_list("pk", flat=True))
        form = AssignLeadsForm(
            request.POST if "apply" in request.POST else None,
            organization=profile.organization,
        )
        if "apply" in request.POST and form.is_valid():
            with transaction.atomic():
                for lead in queryset:
                    assign_lead(
                        organization=profile.organization,
                        lead_id=lead.pk,
                        actor=request.user,
                        assigned_to=form.cleaned_data["assignee"],
                    )
            self.message_user(
                request,
                f"Assigned {len(selected_ids)} lead(s).",
                messages.SUCCESS,
            )
            return None
        return TemplateResponse(
            request,
            "admin/crm/lead/assign_selected.html",
            {
                **self.admin_site.each_context(request),
                "opts": self.model._meta,
                "form": form,
                "selected_ids": selected_ids,
                "action_name": "assign_selected_to_executive",
                "title": "Assign selected leads",
            },
        )

    @admin.action(description="Move selected leads to Contacted")
    def mark_selected_contacted(self, request, queryset):
        profile = get_consultant(request.user)
        stage = PipelineStage.objects.filter(
            organization=profile.organization,
            key="contacted",
            enabled=True,
        ).first()
        if not stage:
            self.message_user(request, "The Contacted stage is not configured.", messages.ERROR)
            return
        count = 0
        with transaction.atomic():
            for lead in queryset:
                change_lead_stage(
                    organization=profile.organization,
                    lead_id=lead.pk,
                    actor=request.user,
                    stage=stage,
                )
                count += 1
        self.message_user(request, f"Updated {count} lead(s).", messages.SUCCESS)

    @admin.action(description="Archive selected leads")
    def archive_selected(self, request, queryset):
        profile = get_consultant(request.user)
        if not profile or profile.role != Consultant.Role.ADMIN:
            raise PermissionDenied("Only organization admins can archive leads.")
        count = 0
        with transaction.atomic():
            for lead in queryset:
                archive_lead(
                    organization=profile.organization,
                    lead_id=lead.pk,
                    actor=request.user,
                )
                count += 1
        self.message_user(request, f"Archived {count} lead(s).", messages.SUCCESS)


class ActivityAdmin(OrganizationScopedAdmin):
    list_display = ["created_at", "lead", "kind", "title", "actor"]
    list_filter = ["kind"]
    search_fields = ["lead__name", "title", "description"]
    readonly_fields = ["id", "organization", "lead", "actor", "kind", "title", "description", "created_at", "updated_at"]

    def get_queryset(self, request):
        queryset = super().get_queryset(request).select_related("lead", "actor")
        profile = get_consultant(request.user)
        if profile and profile.role == Consultant.Role.SALES_EXECUTIVE:
            queryset = queryset.filter(lead__assigned_to=profile)
        return queryset

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


class RelatedOrganizationAdmin(admin.ModelAdmin):
    relation_path = ""

    def get_queryset(self, request):
        organization = _organization_for(request)
        if organization is None:
            return super().get_queryset(request).none()
        return super().get_queryset(request).filter(
            **{f"{self.relation_path}__organization": organization}
        )


class InvoiceLineAdmin(RelatedOrganizationAdmin):
    relation_path = "invoice"


class PaymentAdmin(RelatedOrganizationAdmin):
    relation_path = "invoice"


class ItineraryDayAdmin(RelatedOrganizationAdmin):
    relation_path = "itinerary"


admin.site.unregister(User)
admin.site.register(User, CRMUserAdmin)
admin.site.register(Organization, OrganizationAdmin)
admin.site.register(Consultant, OrganizationScopedAdmin)
admin.site.register(Activity, ActivityAdmin)
admin.site.register(
    [
        Booking,
        Campaign,
        Customer,
        Deal,
        Hotel,
        Invoice,
        LeadSource,
        PipelineStage,
        Quotation,
        Supplier,
        Task,
        TourPackage,
        Voucher,
    ],
    OrganizationScopedAdmin,
)
admin.site.register(InvoiceLine, InvoiceLineAdmin)
admin.site.register(Payment, PaymentAdmin)
admin.site.register(ItineraryDay, ItineraryDayAdmin)
admin.site.register(Itinerary, OrganizationScopedAdmin)
