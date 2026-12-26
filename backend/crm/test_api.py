from django.contrib.auth import get_user_model
from django.test import Client, RequestFactory, TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .admin import LeadAdmin
from .models import Activity, Consultant, Lead, LeadSource, Organization, PipelineStage
from .services import ingest_lead

User = get_user_model()


class LeadAPITests(TestCase):
    def setUp(self):
        self.organization = Organization.objects.create(name="Travel")
        self.other_organization = Organization.objects.create(name="Other Travel")
        self.source = LeadSource.objects.create(
            organization=self.organization,
            key="manual-entry",
            label="Manual Entry",
        )
        self.stage = PipelineStage.objects.create(
            organization=self.organization,
            key="new",
            label="New Enquiry",
        )
        self.contacted_stage = PipelineStage.objects.create(
            organization=self.organization,
            key="contacted",
            label="Contacted",
            position=1,
        )
        self.executive_user, self.executive = self.make_member(
            "exec",
            self.organization,
            Consultant.Role.SALES_EXECUTIVE,
        )
        self.other_executive_user, self.other_executive = self.make_member(
            "exec2",
            self.organization,
            Consultant.Role.SALES_EXECUTIVE,
        )
        self.manager_user, self.manager = self.make_member(
            "manager",
            self.organization,
            Consultant.Role.SALES_MANAGER,
        )
        self.other_org_user, self.other_org_member = self.make_member(
            "other",
            self.other_organization,
            Consultant.Role.SALES_EXECUTIVE,
        )
        self.client = APIClient()

    def make_member(self, username, organization, role, *, active=True, is_staff=False):
        user = User.objects.create_user(
            username=username,
            email=f"{username}@example.com",
            password="Secure-test-password-2026",
            is_staff=is_staff,
        )
        consultant = Consultant.objects.create(
            user=user,
            organization=organization,
            role=role,
            name=username.title(),
            email=user.email,
            active=active,
        )
        return user, consultant

    def make_lead(self, *, assigned_to, organization=None):
        organization = organization or self.organization
        source = self.source if organization == self.organization else LeadSource.objects.create(
            organization=organization,
            key="manual-entry",
            label="Manual Entry",
        )
        stage = self.stage if organization == self.organization else PipelineStage.objects.create(
            organization=organization,
            key="new",
            label="New Enquiry",
        )
        lead, _ = ingest_lead(
            organization=organization,
            source=source,
            stage=stage,
            data={"name": "Traveller", "destination": "Goa"},
        )
        lead.assigned_to = assigned_to
        lead.save(update_fields=["assigned_to", "updated_at"])
        return lead

    def test_login_returns_access_and_httponly_refresh_cookie(self):
        response = self.client.post(
            "/api/v1/auth/login/",
            {"email": self.executive.email, "password": "Secure-test-password-2026"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        self.assertTrue(response.cookies["crm_refresh"]["httponly"])
        self.assertEqual(response.data["user"]["role"], "Sales Executive")
        self.assertTrue(self.executive_user.check_password("Secure-test-password-2026"))

    def test_executives_only_list_their_org_assigned_leads(self):
        own_lead = self.make_lead(assigned_to=self.executive)
        self.make_lead(assigned_to=self.other_executive)
        self.make_lead(
            assigned_to=self.other_org_member,
            organization=self.other_organization,
        )
        self.client.force_authenticate(self.executive_user)

        response = self.client.get("/api/v1/leads/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["id"], str(own_lead.pk))

    def test_lead_options_are_organization_scoped_and_executive_limited(self):
        self.client.force_authenticate(self.executive_user)

        response = self.client.get("/api/v1/leads/options/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [member["id"] for member in response.data["assignees"]],
            [str(self.executive.pk)],
        )
        self.assertEqual(
            {source["label"] for source in response.data["sources"]},
            {"Manual Entry"},
        )

    def test_executive_cannot_assign_or_access_another_leads_record(self):
        other_lead = self.make_lead(assigned_to=self.other_executive)
        self.client.force_authenticate(self.executive_user)

        detail = self.client.patch(
            f"/api/v1/leads/{other_lead.pk}/",
            {"destination": "Ladakh"},
            format="json",
        )
        assignment = self.client.post(
            f"/api/v1/leads/{other_lead.pk}/assign/",
            {"assignedToId": str(self.executive.pk)},
            format="json",
        )

        self.assertEqual(detail.status_code, 404)
        self.assertEqual(assignment.status_code, 403)

    def test_executive_created_lead_is_assigned_to_them_and_has_history(self):
        self.client.force_authenticate(self.executive_user)

        response = self.client.post(
            "/api/v1/leads/",
            {
                "name": "New Traveller",
                "destination": "Kerala",
                "source": "Manual Entry",
                "status": "new",
                "budget": "1234.50",
                "initialNote": "Asked for a quiet hotel.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["assignedToId"], self.executive.pk)
        self.assertEqual(response.data["leadNumber"], 1001)
        self.assertEqual(response.data["source"], "Manual Entry")
        self.assertEqual(
            set(
                Activity.objects.filter(lead_id=response.data["id"]).values_list("kind", flat=True)
            ),
            {"assigned", "created", "note"},
        )

    def test_manager_assignment_is_same_org_active_executive_only(self):
        lead = self.make_lead(assigned_to=self.executive)
        self.client.force_authenticate(self.manager_user)

        response = self.client.post(
            f"/api/v1/leads/{lead.pk}/assign/",
            {"assignedToId": str(self.other_executive.pk)},
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        lead.refresh_from_db()
        self.assertEqual(lead.assigned_to_id, self.other_executive.pk)
        self.assertTrue(
            Activity.objects.filter(
                lead=lead,
                kind="assigned",
                actor=self.manager,
            ).exists()
        )

    def test_manager_cannot_assign_cross_org_or_inactive_executives(self):
        lead = self.make_lead(assigned_to=self.executive)
        inactive_user, inactive = self.make_member(
            "inactive",
            self.organization,
            Consultant.Role.SALES_EXECUTIVE,
            active=False,
        )
        self.client.force_authenticate(self.manager_user)

        cross_org = self.client.post(
            f"/api/v1/leads/{lead.pk}/assign/",
            {"assignedToId": str(self.other_org_member.pk)},
            format="json",
        )
        inactive_response = self.client.post(
            f"/api/v1/leads/{lead.pk}/assign/",
            {"assignedToId": str(inactive.pk)},
            format="json",
        )

        self.assertEqual(cross_org.status_code, 400)
        self.assertEqual(inactive_response.status_code, 400)
        self.assertTrue(inactive_user.check_password("Secure-test-password-2026"))

    def test_activity_and_follow_up_are_recorded_server_side(self):
        lead = self.make_lead(assigned_to=self.executive)
        self.client.force_authenticate(self.executive_user)

        call = self.client.post(
            f"/api/v1/leads/{lead.pk}/activities/",
            {"type": "call", "title": "Call logged", "description": "Discussed travel dates."},
            format="json",
        )
        follow_up = self.client.post(
            f"/api/v1/leads/{lead.pk}/follow-up/",
            {"followUpDate": "2027-01-03T10:00:00Z"},
            format="json",
        )

        self.assertEqual(call.status_code, 201, call.data)
        self.assertEqual(follow_up.status_code, 200, follow_up.data)
        lead.refresh_from_db()
        self.assertEqual(lead.stage_id, self.contacted_stage.pk)
        self.assertEqual(lead.follow_up_date.isoformat(), "2027-01-03T10:00:00+00:00")
        self.assertTrue(Activity.objects.filter(lead=lead, kind="call").exists())
        self.assertTrue(Activity.objects.filter(lead=lead, kind="task").exists())


class LeadAdminServiceTests(TestCase):
    def test_admin_save_uses_workflow_service_and_records_stage_change(self):
        organization = Organization.objects.create(name="Admin Travel")
        source = LeadSource.objects.create(
            organization=organization,
            key="manual-entry",
            label="Manual Entry",
        )
        new_stage = PipelineStage.objects.create(
            organization=organization,
            key="new",
            label="New Enquiry",
        )
        contacted_stage = PipelineStage.objects.create(
            organization=organization,
            key="contacted",
            label="Contacted",
        )
        user = User.objects.create_superuser(
            username="admin",
            email="admin@example.com",
            password="Secure-admin-password-2026",
        )
        Consultant.objects.create(
            user=user,
            organization=organization,
            role=Consultant.Role.ADMIN,
            name="Admin",
            email=user.email,
        )
        request = RequestFactory().post("/admin/crm/lead/add/")
        request.user = user
        model_admin = LeadAdmin(Lead, None)
        lead = Lead(
            organization=organization,
            source=source,
            stage=new_stage,
            name="Admin Traveller",
            destination="Goa",
        )

        model_admin.save_model(request, lead, form=None, change=False)
        lead.stage = contacted_stage
        model_admin.save_model(request, lead, form=None, change=True)

        self.assertEqual(lead.lead_number, 1001)
        self.assertTrue(Activity.objects.filter(lead=lead, kind="created").exists())
        self.assertTrue(Activity.objects.filter(lead=lead, kind="status_change").exists())


class CRMAdminUserTests(TestCase):
    def test_crm_admin_can_add_users_without_global_auth_permissions(self):
        organization = Organization.objects.create(name="CRM Admin Travel")
        admin_user = User.objects.create_user(
            username="crm-admin",
            email="crm-admin@example.com",
            password="Secure-admin-password-2026",
            is_staff=True,
        )
        Consultant.objects.create(
            user=admin_user,
            organization=organization,
            role=Consultant.Role.ADMIN,
            name="CRM Admin",
            email=admin_user.email,
        )
        self.assertFalse(admin_user.has_perm("auth.add_user"))
        self.assertFalse(admin_user.has_perm("auth.change_user"))
        client = Client()
        client.force_login(admin_user)

        add_url = reverse("admin:auth_user_add")
        self.assertEqual(client.get(add_url).status_code, 200)
        response = client.post(
            add_url,
            {
                "username": "new-executive",
                "email": "new-executive@example.com",
                "password1": "Strong-executive-password-2026",
                "password2": "Strong-executive-password-2026",
                "consultant_profile-TOTAL_FORMS": "1",
                "consultant_profile-INITIAL_FORMS": "0",
                "consultant_profile-MIN_NUM_FORMS": "1",
                "consultant_profile-MAX_NUM_FORMS": "1",
                "consultant_profile-0-organization": str(organization.pk),
                "consultant_profile-0-role": Consultant.Role.SALES_EXECUTIVE,
                "consultant_profile-0-name": "New Executive",
                "consultant_profile-0-email": "new-executive@example.com",
                "consultant_profile-0-phone": "",
                "consultant_profile-0-department": "",
                "consultant_profile-0-active": "on",
                "consultant_profile-0-monthly_target": "0.00",
            },
        )

        self.assertEqual(response.status_code, 302, response.context)
        created = User.objects.get(username="new-executive")
        self.assertTrue(created.check_password("Strong-executive-password-2026"))
        self.assertEqual(created.consultant_profile.organization, organization)
        self.assertEqual(created.consultant_profile.role, Consultant.Role.SALES_EXECUTIVE)
        self.assertFalse(created.is_staff)

    def test_crm_admin_cannot_change_users_from_another_organization(self):
        organization = Organization.objects.create(name="CRM Admin Travel")
        other_organization = Organization.objects.create(name="Other Travel")
        admin_user = User.objects.create_user(
            username="crm-admin",
            email="crm-admin@example.com",
            password="Secure-admin-password-2026",
            is_staff=True,
        )
        Consultant.objects.create(
            user=admin_user,
            organization=organization,
            role=Consultant.Role.ADMIN,
            name="CRM Admin",
            email=admin_user.email,
        )
        other_user = User.objects.create_user(
            username="other-user",
            email="other@example.com",
            password="Secure-other-password-2026",
        )
        Consultant.objects.create(
            user=other_user,
            organization=other_organization,
            role=Consultant.Role.SALES_EXECUTIVE,
            name="Other User",
            email=other_user.email,
        )
        client = Client()
        client.force_login(admin_user)

        response = client.get(reverse("admin:auth_user_change", args=[other_user.pk]))
        self.assertRedirects(response, reverse("admin:index"))
        user_list = client.get(reverse("admin:auth_user_changelist"))
        self.assertEqual(user_list.status_code, 200)
        self.assertNotContains(user_list, "other@example.com")

    def test_admin_creates_hashed_user_with_role_and_organization_profile(self):
        organization = Organization.objects.create(name="Account Travel")
        admin_user = User.objects.create_superuser(
            username="root",
            email="root@example.com",
            password="Secure-root-password-2026",
        )
        client = Client()
        client.force_login(admin_user)

        response = client.post(
            reverse("admin:auth_user_add"),
            {
                "username": "sales-user",
                "email": "sales@example.com",
                "password1": "Strong-sales-password-2026",
                "password2": "Strong-sales-password-2026",
                "consultant_profile-TOTAL_FORMS": "1",
                "consultant_profile-INITIAL_FORMS": "0",
                "consultant_profile-MIN_NUM_FORMS": "1",
                "consultant_profile-MAX_NUM_FORMS": "1",
                "consultant_profile-0-organization": str(organization.pk),
                "consultant_profile-0-role": Consultant.Role.SALES_EXECUTIVE,
                "consultant_profile-0-name": "Sales User",
                "consultant_profile-0-email": "sales@example.com",
                "consultant_profile-0-phone": "",
                "consultant_profile-0-department": "",
                "consultant_profile-0-active": "on",
                "consultant_profile-0-monthly_target": "0.00",
            },
        )

        self.assertEqual(response.status_code, 302, response.context)
        created = User.objects.get(username="sales-user")
        profile = created.consultant_profile
        self.assertTrue(created.check_password("Strong-sales-password-2026"))
        self.assertFalse(created.is_staff)
        self.assertEqual(profile.role, Consultant.Role.SALES_EXECUTIVE)
        self.assertEqual(profile.organization, organization)


class CRMAdminLeadTests(TestCase):
    def test_crm_admin_can_create_organization_lead_without_model_permissions(self):
        organization = Organization.objects.create(name="Lead Admin Travel")
        source = LeadSource.objects.create(
            organization=organization,
            key="manual-entry",
            label="Manual Entry",
        )
        stage = PipelineStage.objects.create(
            organization=organization,
            key="new",
            label="New Enquiry",
        )
        admin_user = User.objects.create_user(
            username="lead-admin",
            email="lead-admin@example.com",
            password="Secure-admin-password-2026",
            is_staff=True,
        )
        Consultant.objects.create(
            user=admin_user,
            organization=organization,
            role=Consultant.Role.ADMIN,
            name="Lead Admin",
            email=admin_user.email,
        )
        executive_user = User.objects.create_user(
            username="lead-executive",
            email="lead-executive@example.com",
            password="Secure-executive-password-2026",
        )
        executive = Consultant.objects.create(
            user=executive_user,
            organization=organization,
            role=Consultant.Role.SALES_EXECUTIVE,
            name="Lead Executive",
            email=executive_user.email,
        )
        self.assertFalse(admin_user.has_perm("crm.add_lead"))
        client = Client()
        client.force_login(admin_user)

        self.assertContains(client.get(reverse("admin:index")), "Leads")
        add_url = reverse("admin:crm_lead_add")
        add_form = client.get(add_url)
        self.assertEqual(add_form.status_code, 200)
        self.assertEqual(
            add_form.context["adminform"].form.fields["source"].queryset.get(),
            source,
        )
        self.assertEqual(
            list(
                add_form.context["adminform"]
                .form.fields["assigned_to"]
                .queryset.values_list("pk", flat=True)
            ),
            [executive.pk],
        )
        response = client.post(
            add_url,
            {
                "name": "Admin Created Lead",
                "organization": str(organization.pk),
                "source": str(source.pk),
                "stage": str(stage.pk),
                "assigned_to": str(executive.pk),
                "adults": "1",
                "children": "0",
                "budget": "0",
                "priority": "medium",
                "lead_score": "0",
                "activities-TOTAL_FORMS": "0",
                "activities-INITIAL_FORMS": "0",
                "activities-MIN_NUM_FORMS": "0",
                "activities-MAX_NUM_FORMS": "1000",
            },
        )

        self.assertEqual(response.status_code, 302, response.context)
        lead = Lead.objects.get(name="Admin Created Lead")
        self.assertEqual(lead.organization, organization)
        self.assertEqual(lead.source, source)
        self.assertEqual(lead.stage, stage)
        self.assertEqual(lead.assigned_to, executive)
        self.assertTrue(Activity.objects.filter(lead=lead, kind="created").exists())
