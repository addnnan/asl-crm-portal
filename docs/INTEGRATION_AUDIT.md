# ClearSight CRM integration audit

**Step:** 1 — analyze only  
**Date:** 2026-12-25  
**Scope:** Current Django backend and React/TypeScript frontend, including models, serializers, services, URLs, admin, settings, migrations, tests, contexts, types, storage, mock data, and routed pages.

No application code was changed for this audit. The worktree already contained uncommitted admin/setup changes (`backend/config/settings.py`, `backend/config/urls.py`, `backend/crm/admin.py`, `backend/crm/tests.py`, and the two READMEs) before this audit began. Findings below describe that current working tree, not a clean commit.

## Executive summary

The React app and Django backend are currently two separate systems. React reads mock data and browser storage; it has no API client, request URL, or call to Django. Django has domain models, serializers, service functions, migrations, and a development admin, but no REST views or `/api/v1/` routes. Opening Django admin therefore does not make the React records appear in Django, and changing a React record does not update the database.

The largest prerequisites for the requested lead milestone are:

1. Define an organization-bound authenticated user and server-side role/tenant authorization. The current `Consultant` is not an authenticated user and has no role.
2. Define a lead API contract that reconciles the frontend’s camelCase/pseudo-ID shape with Django’s snake_case/UUID relations and database-backed stages/sources.
3. Move lead creation, assignment, stage changes, and activity history into shared domain services, then call those services from both API and admin paths.
4. Replace client-side fake authentication and CRM persistence with a single API client and explicit loading/empty/error states. Preserve existing browser data before disabling mock seeding.

## Backend inventory and current API surface

- `backend/config/urls.py` routes `/` to `/admin/` and mounts Django admin only. There are no API routes or Django view modules.
- `backend/crm/serializers.py` defines DRF serializers for leads, customers, tasks, and travel-operation records, but no views, viewsets, router, authentication endpoints, or permissions consume them.
- `djangorestframework` is in `requirements.txt`, but `rest_framework` is not in `INSTALLED_APPS` and no `REST_FRAMEWORK` configuration exists.
- `backend/crm/services.py` provides lead ingestion, lead conversion, task completion, lead reporting, pipeline totals, booking from quotation, invoice creation/totals, and payment recording. It does not provide general lead update, assignment, stage-change, or activity-logging operations.
- `backend/crm/admin.py` registers the CRM models with Django’s default `ModelAdmin`; it has no scoped querysets, custom lead `save_model`, inline history, or service-backed bulk actions.
- The frontend has no API client, `VITE_API_BASE_URL` usage, or Vite API proxy configuration.
- Migrations `0001_initial.py` through `0003_...py` create the current domain schema and constraints. They contain no browser-data import or user/role/organization membership model.
- `backend/crm/tests.py` covers existing service behavior and the admin login/root redirect. There are no API, JWT, role, organization-isolation, admin-history, or frontend integration tests.

## Frontend feature to backend mapping

| Frontend feature / current page | Existing backend model(s) | API currently present | Gap |
|---|---|---|---|
| Sign-in, role switcher, profile (`LoginPage`, `TopNavbar`, `SettingsPage`) | Django’s built-in admin auth only; `Consultant` is a CRM contact record | None | Frontend login is simulated and backed by browser data. No app login/JWT, refresh, authenticated profile endpoint, organization membership, or matching backend roles. |
| Lead list, create/edit, bulk assign/status/delete (`LeadsPage`, `LeadFormModal`) | `Lead`, `Organization`, `LeadSource`, `PipelineStage`, `Customer`, `Consultant`, `Activity` | None | No CRUD endpoints. The frontend’s campaign/package/customer references, lead number, last-contact timestamp, notes, and activity array do not map directly to the `Lead` model. |
| Lead detail, call/note log, follow-up, lost/converted actions (`LeadDetailPage`, `LeadQuickDrawer`) | `Lead`, `Activity`, `Task`, `Quotation`, `Booking` | None | No detail/action endpoints. No shared service for updates, assignments, stage transitions, notes, calls, or follow-up history; frontend changes currently update local state only. |
| Visual pipeline and drag/drop stage changes (`PipelinePage`) | `PipelineStage`, `Lead` | None | Stages are organization-scoped rows, not a configured seed or fixed enum. No stage list/action API or authorization. |
| Customers and WhatsApp consent (`CustomersPage`) | `Customer`, with optional `Lead.customer` relation | None | No customer endpoints. Frontend-only `customerCode` and `passportNumber`; duplicate matching and consent changes are only client-side. |
| Tour packages (`PackagesPage`) | `TourPackage` | None | Serializer exists but no endpoint. Frontend `bookingsCount` has no model field; field names and JSON types need an adapter. |
| Day-by-day itineraries (`ItinerariesPage`) | `Itinerary`, `ItineraryDay` | None | Serializer exists but no endpoint. Frontend itinerary number, duration, and AI metadata are absent or represented differently. AI generation is local simulation. |
| Quotations and costing (`QuotationsPage`, `QuotationFormModal`) | `Quotation`, plus `Lead`, `Customer`, `Itinerary`, `TourPackage`, `Consultant` | None | Serializer exists but no endpoint. Several displayed travel/customer snapshot fields are not stored on `Quotation`; UI field names differ. |
| Booking creation and operations (`BookingsPage`, `ConvertToBookingModal`) | `Booking`, `Quotation`, `Lead`, `Customer` | None | Serializer exists but no endpoint. The UI has payment and operations details not represented as the same fields; conversion currently happens entirely in React. |
| Invoices and receipts (`InvoicesPage`) | `Invoice`, `InvoiceLine`, `Payment`, `Booking`, `Customer` | None | Serializers exist but no endpoints. The backend derives totals from lines/payments, while the UI stores totals, status, and receipts on an invoice object. |
| Vouchers (`VouchersPage`) | `Voucher`, `Booking` | None | Serializer exists but no endpoint. The UI voucher contains substantially more travel/dispatch/customer fields than the model. |
| Tasks and follow-ups (`TasksPage`, lead detail) | `Task`, `Lead`, `Consultant` | None | Serializer and `complete_task` exist, but no API. Frontend `completed` boolean maps to backend `completed_at`; task `kind` has no backend choices. |
| Inbox, conversations, messages, templates, reminders (`InboxPage`) | No conversation/message/template/reminder models | None | Entirely browser simulation; no persistent inbox model, delivery state, or messaging API. |
| Campaigns (`CampaignsPage`) | `Campaign`, `LeadSource` | None | Serializer exists but no endpoint. Frontend lead counts/conversions are maintained in local state; there is no lead-to-campaign foreign key. |
| Team, roles, assignment (`TeamPage`) | `Consultant`, Django built-in admin user | None | No CRM user model or role/organization relation. Team profiles/passwords are local data; backend consultant records cannot authenticate. |
| Dashboard (`DashboardPage`) | `Lead`, `Booking`, `Quotation`, `Deal`; reporting service helpers | None | UI calculates aggregates over browser arrays. Backend has only limited Python reporting functions, not a dashboard endpoint. |
| Reports (`ReportsPage`) | `Lead`, `Deal`; `lead_report`, `pipeline_value` | None | No report API; existing helpers cover only lead counts by stage/source and deal value. |
| Settings, workspace lookup data, appearance (`SettingsPage`, `CustomizationPanel`, `ThemeContext`) | `Organization`, `LeadSource`, `PipelineStage` only | None | No settings, office, destination, notification, document-template, or appearance models/endpoints. Most configuration is browser-only. |
| Audit timeline (`AuditLogPage`) | `Activity` is a partial lead timeline, not a general audit record | None | Frontend audit entries are local and cover many entity types. No immutable server-side audit model or admin/API event capture. |
| Meta provider placeholders and simulated intake | `mock_providers.py`, `simulate_lead` management command; `Lead.external_id/source_metadata` | None | The mock command creates synthetic records only. No `integrations` app, webhook, signature check, provider configuration, or integration log. |
| How-it-works guide and UI customization | Static `guideData.ts`; browser UI preferences | Not applicable | Static guide can remain frontend-only. UI appearance and global UI toggles are also currently local-only. |

## TypeScript and Django contract mismatches

All current DRF serializers emit Django field names (snake_case); there is no camelCase adapter. Most TypeScript records use camelCase. IDs in the frontend mocks include prefixed/generated strings such as `lead-*` and `usr-*`, while Django records use UUID primary keys and foreign-key relations.

| Area | Frontend TypeScript shape / enum | Django shape | Integration consequence |
|---|---|---|---|
| Lead identity and ownership | `id: string`, numeric `leadNumber`, optional `customerId`, `assignedToId` | UUID `id`; required `organization`; nullable `customer` and `assigned_to` UUID relations; no lead number | Use stable server UUIDs and an explicit display-number policy. Organization must be assigned from the authenticated user, never trusted from the request body. |
| Lead stage | `Lead.status`: `new`, `contacted`, `interested`, `qualified`, `proposal_sent`, `negotiation`, `converted`, `lost` | Required FK to `PipelineStage` with organization-specific `key`, `label`, `position`, and `enabled`; no fixed `choices` | Seed/map the eight UI stages per organization and agree whether `converted` means the same as “Booked.” Do not accept arbitrary cross-organization stage IDs. |
| Lead source and campaign | `Lead.source` is a union of four display labels; required `campaignId`/`campaignName` | `Lead.source` is a required FK to `LeadSource` (`key`, `label`); `Campaign` points to a source, but `Lead` has no campaign FK | Map source labels to stable source keys. Decide whether to add a campaign relation or remove/derive the frontend’s campaign fields; update campaign lead/conversion counts server-side. |
| Lead travel/contact data | CamelCase fields, `budget: number`, dates as strings, `hotelPreference` and `tripType` are required unions | Snake_case fields; `budget` is `DecimalField`; travel dates nullable; trip/hotel are unconstrained strings | Add explicit serialization/validation and null handling. Decimal API values should be treated as decimal strings or safely normalized, not assumed to be JSON numbers. |
| Lead-only UI fields | `lastContactedAt`, `notes[]`, `activities[]`, `packageId`, campaign snapshots | No lead `last_contacted_at`, notes, package, or nested arrays; `Activity` is a separate model; no dedicated Note model | Define a server-owned activity/timeline API and decide how to persist last contact, package association, notes, and campaign snapshots. Current `LeadSerializer` also omits `source_metadata` and `updated_at`. |
| Lead validation | UI form requires email/phone/dates, score 1–100; source/status/trip/hotel enums are fixed | Email and phone may be blank; dates nullable; score permits default 0 and only `clean()` caps values above 100; trip/hotel/priority are free-form `CharField`s | Align requiredness and validation. `Model.save()` does not automatically call `full_clean()`; the current model check is not a universal write safeguard. |
| Activity and actor | `LeadActivity.type` includes created/status/assignment/note/call/email/WhatsApp/meeting/task/quotation/booking/lost; actor is display name | `Activity.kind` is free text, actor is nullable `Consultant` FK; only a few service operations create activity rows | Define stable event kinds, actor identity, event metadata, and which actions must be atomic with activity creation. |
| Customer | `customerCode`, `passportNumber`, consent enum `Opted In`/`Pending`/`Opted Out` | No customer code/passport; consent is a free-form `CharField` defaulting to `Pending` | Decide whether to add fields and enforce the consent enum. |
| Task | `type`, `dueDate`, `completed: boolean`, `completedAt` | `kind`, `due_date`, `completed_at`; no `completed` field; kind/priority are unconstrained strings | Map the names and derive `completed` from `completed_at`; establish matching task-kind values and timezone handling. |
| Package | `region` is `Domestic | International`; has `bookingsCount`; `hotelCategory` uses UI preference union | `region` is an unconstrained string (`max_length=20`); no `bookings_count`; hotel category is a free string | Enforce allowed values if the UI remains fixed; derive booking counts rather than trusting client values. |
| Itinerary | `itineraryNumber`, duration, `aiPromptSummary`, `isAiGenerated`, nested `days` | No itinerary number/duration; `prompt_summary`, `generated`; `ItineraryDay` child rows | Map or intentionally omit frontend-only fields; synchronize nested child writes transactionally. |
| Quotation | `quoteNumber`, `flightAndTransfers`, `taxesAndFees`, `totalAmount`, travel party/date snapshots, `assignedToId` | `number`, `transfers`, `taxes`, derived `total`, lead/customer/itinerary/package and `assigned_to`; no quote travel-date/party fields | Agree on names and snapshot semantics. Total is derived in Django; don’t trust a client-submitted total. |
| Booking | `bookingNumber`, `bookingStatus`, `paymentStatus`, extensive traveler/operations fields | `number`, free-form `status`, `total_amount`, `paid_amount`, JSON `operations`; only limited lead/quote/customer/date data | Decide which fields are authoritative snapshots and which are relations. Add status validation and map operations structure. |
| Invoice and payment | Invoice has denormalized `subtotal`, tax/total/balance/status and nested `lineItems`/`receipts`; amounts typed `number` | Invoice totals derive from `InvoiceLine` and `Payment`; payment has free-form `method`; services calculate totals with `Decimal` | Use nested serializers/actions or separate resources; return derived totals consistently. UI `PaymentMethod` is a fixed union, backend accepts arbitrary strings. |
| Supplier/hotel | Supplier includes code, city, GST, rating; hotel includes contact/check-in fields and `starCategory` | Supplier lacks those fields; Hotel uses `category`, has supplier, address, amenities, rates, cancellation policy | Decide field additions versus UI removal/derivation; map `starCategory` to `category`. |
| Voucher | Frontend voucher includes booking/customer snapshots, title, dispatch/check-in data and issuer | Model has booking, `kind`, supplier, confirmation number, dates, details | Significant field and naming mismatch; agree on required stored versus derived document snapshot fields. |
| Campaign | `leadsGenerated`, `conversions`, source display label | No counts; source FK; status is free-form `CharField` | Compute counts from relations or maintain with transactional business services; validate campaign statuses. |
| User/Consultant | Frontend `User` includes role, phone, office, monthly target, avatar, joined date, and optional plaintext password | `Consultant` has UUID, name, email, department, active, organization; Django admin authentication uses a separate built-in user with its own primary key | Decide which profile fields belong on the auth user versus consultant profile; map IDs and never carry frontend passwords into the backend. |
| Settings/audit | Rich `CrmSettings`, office, dashboard, template, and audit types | No corresponding CRM settings/audit models; `Activity` is lead-specific | Design organization-bound settings and server audit event models before exposing these contracts. |

### Enum and numeric policy decisions

- `LeadStatus`, `LeadSource`, task types, quotation/booking/invoice statuses, payment methods, supplier/hotel/voucher categories, and WhatsApp consent are fixed TypeScript unions but mostly unrestricted Django strings or foreign keys. Current source/stage lists exist only as UI constants/settings and have no backend seed migration.
- React represents money as JavaScript `number`; Django uses `DecimalField`. DRF `DecimalField` representation and frontend normalization need an explicit contract to avoid precision loss.
- Frontend dates are string values; Django mixes nullable `DateField` and `DateTimeField`. The API must define timezone-aware timestamp formats and distinguish date-only fields.

## Authentication, authorization, and organization isolation

1. **No application identity model:** Django uses its default admin authentication. `Consultant` has name/email/active/department, but no password, role, organization membership as an identity, or link to a Django user.
2. **Frontend auth is not authentication:** `AuthContext` reads a browser `User`, checks a plaintext password against `mockUsers.ts`, stores the selected user in local storage, and allows `switchRoleDemo`. Login and password-reset flows are simulated. The seeded demo passwords are shipped in frontend source and are not safe credentials.
3. **Frontend permissions are presentation only:** `ROLE_PERMISSIONS`, `ModuleGate`, and the role matrix affect the UI; they cannot protect API data. The layout’s login gate is likewise not a server authorization check.
4. **No JWT or refresh mechanism:** No JWT dependency/configuration, login/refresh endpoints, API authentication class, token cookie, or logout/revocation flow is present. If refresh is in an HttpOnly cookie, the browser client also needs credentialed requests and an explicit CSRF strategy for cookie-authenticated refresh/logout.
5. **Organization fields do not enforce tenancy:** Most domain rows have an `organization` FK, but no API exists to filter by the authenticated organization. The default admin registration lists all rows visible under Django model permissions and provides no tenant scoping.
6. **Cross-organization relation enforcement is partial:** `Lead.clean()` checks organization agreement for its source, stage, customer, and consultant, plus date order and maximum score. It runs only when explicitly invoked or through model-form validation; arbitrary `.save()` calls do not automatically run it. Other models’ cross-organization relations are not similarly validated. Related selectors in the current admin are not restricted to an organization.
7. **Assignment requirement is unsupported:** `Consultant.active` exists, but there is no backend role field to determine “Sales Executive” and no service/query enforcing active + same organization.
8. **Admin writes bypass the requested service path:** Default admin saves `Lead` directly. There are no shared lead update/assign/stage/activity services or admin actions calling one. Direct admin edits can therefore omit timeline events. `Activity` itself is registered as a normal editable model.
9. **Least privilege is not configured for the CRM:** Django admin’s built-in model permissions are not equivalent to Admin/Manager/Executive CRM rules. There is no restriction for an executive to see only their assigned leads.

## Browser storage and mock-data inventory

### Persisted data keys

`src/utils/storage.ts` defines the `clearsight_travel_crm_v1_` prefix. `CrmContext` loads each of these keys from local storage, uses a matching `INITIAL_*` object/array when a key is absent or unreadable, and writes state back in effects:

| Key suffix | Context state | Initial data source |
|---|---|---|
| `leads` | Leads | `mockLeads.ts` |
| `customers` | Customers | `mockCustomers.ts` (derived in part from mock leads) |
| `itineraries` | Itineraries | `mockItineraries.ts` |
| `suppliers`, `hotels` | Suppliers and hotel properties | `mockSuppliers.ts` |
| `packages` | Tour packages | `mockPackages.ts` |
| `quotations` | Quotations | `mockQuotations.ts` |
| `bookings` | Bookings | `mockBookings.ts` |
| `vouchers`, `invoices`, `whatsapp_templates`, `whatsapp_reminders`, `audit_logs` | Operations and local timeline | `mockOperations.ts` (some invoices/vouchers are built from mock bookings) |
| `tasks` | Tasks | `mockTasks.ts` |
| `campaigns` | Campaigns | `mockCampaigns.ts` |
| `conversations` | Conversations/messages | `mockConversations.ts` |
| `team` | Team/user profiles | `mockUsers.ts` |
| `settings` | CRM configuration | `mockSettings.ts` |
| `auth_user`, `remember_email` | Current fake user and remembered email | fake user selection/default email in `AuthContext` |

`resetDemoData()` removes every CRM storage key except `auth_user` and `remember_email`, then resets all context state to the mock constants. It must not be reused as a server-data reset operation.

### Appearance storage

`ThemeContext` directly reads/writes `clearsight_travel_crm_v1_theme`, `clearsight_travel_crm_v1_sidebar_mode`, `clearsight_travel_crm_v1_user_prefs_{userId|guest}`, and `clearsight_travel_crm_v1_global_ui`. These represent theme/sidebar, per-user appearance, and global UI customization; they are distinct from the CRM business records and can remain browser-local if that is the intended product behavior.

### Other mock behavior and failure handling

- `LoginPage` imports `DEMO_AUTH_CREDENTIALS`; `AuthContext` falls back to `INITIAL_TEAM_MEMBERS`. `TeamPage` and `CrmContext.addTeamMember` operate on local profiles and can assign a default plaintext demo password.
- `CrmContext.simulateIncomingLead()` generates sample leads, assigns demo consultants/campaigns, and updates local integration timestamps. `backend/crm/mock_providers.py` and `simulate_lead` are a separate backend synthetic-data utility; neither is a live Meta provider.
- `guideData.ts` is static instructional content. `useSimulatedLoading` supplies timed UI loading states; it is not evidence of an API request.
- `storage.ts` silently returns fallback data on read/parse errors and ignores storage write/remove failures. API integration must not preserve a success-shaped fallback for failed server reads/writes; the user explicitly requires visible loading, empty, and error states.
- The frontend’s context is the state/mutation layer used by all routed feature pages and their modals. Replacing only a page’s list fetch would leave create/update actions writing local storage.

## Migration and data-preservation risks

1. **No browser-to-server import exists.** Browser data is per-browser/per-origin and may contain users’ only current changes. The audit found no export, import, or reconciliation path. Do not clear the storage namespace or reseed from backend until there is an explicit, tested export/backup and migration plan.
2. **Mock IDs are not database IDs.** Existing local records use generated/prefixed IDs and nested copies, while the backend uses UUIDs and foreign keys. Build and validate an old-ID-to-new-UUID map and resolve relationships before import.
3. **Organization and lookup rows are required.** Backend leads require organization, source, and stage; source/stage are organization-specific. Existing browser records have display labels and no organization key. The importing user must choose/confirm the organization and map each source/stage before insert.
4. **User/role schema timing matters.** Adding a custom `AUTH_USER_MODEL` after initial Django migrations have been applied is substantially more complex than choosing it before production data. Decide the user model and org relationship before the first shared-user deployment; test any existing local DB migration on a copy.
5. **Several relations cannot be migrated losslessly without a product decision.** Campaign is not attached to Lead in Django; package, lead notes, last-contact timestamps, rich travel snapshots, inbox messages, reminders, audit events, supplier fields, and document snapshots have no direct model fields.
6. **Existing constraints do not cover every workflow invariant.** A database uniqueness constraint exists for external lead IDs scoped by organization/source, but no unique constraint prevents two bookings for the same quotation. `book_quotation()` checks for an existing booking under a row lock; concurrent-create behavior is not covered by the current sequential idempotency test. Add and test the database-level invariant before relying on “never duplicate.”
7. **Tenant consistency is not universal.** Besides lead validation, related organization consistency for tasks, deals, quotations, bookings, campaign sources, hotels/suppliers, invoices/payments, and vouchers must be enforced by services/serializers and, where feasible, database constraints.
8. **Monetary representation differs.** Frontend numbers and locally rounded calculations must be reconciled with server `Decimal` calculations, tax/discount rules, receipt/payment records, and any historical UI totals. Never import client-calculated totals as trusted authoritative values.
9. **Runtime/dependency mismatch:** the runserver output supplied for this project reports Django 6.0.2, while `backend/requirements.txt` declares `Django>=5.2,<5.3`. Resolve and pin the supported runtime before establishing deployment/test baselines.
10. **Database change safety:** the current default is SQLite; PostgreSQL is selected only when `POSTGRES_DB` is set. No production database or data migration was inspected here. Before any production migration: take a verified backup, review `showmigrations`/migration SQL, test forward and rollback behavior against a copy, and obtain explicit approval. Do not drop/recreate tables or overwrite production data.

## Step-by-step implementation plan after approval

### Step 2 — lead workflow milestone

1. Agree and document the lead API contract: JSON names, UUIDs, stage/source keys, nullable fields, timestamps/timezones, decimal representation, pagination/filtering, and error response shape. Preserve frontend display labels through adapters rather than sending labels as foreign keys.
2. Design organization-bound users and the Admin / Sales Manager / Sales Executive role model before user migrations. Keep Django password hashing; do not import browser demo passwords. Define how a superuser selects/creates an organization and how staff users receive an organization.
3. Add JWT login/refresh/logout/current-user endpoints under `/api/v1/`. Keep refresh in an HttpOnly cookie; define cookie flags, CORS credential policy, CSRF protection for cookie-authenticated requests, and access-token lifetime. Avoid storing refresh/access tokens in local storage.
4. Implement server-side permission/queryset rules first: all CRM queries are scoped to the authenticated organization; executives additionally see only assigned leads; managers/admins get their agreed organization scope. Validate every foreign key against that same organization.
5. Add a single lead service layer for create/update, assignment, stage transition, follow-up, and activity creation. Make database writes and corresponding history atomic. Use that service from API actions and custom Django admin `save_model`/bulk actions; restrict admin relationship choices by organization and assignment to active same-org executives.
6. Build `/api/v1/` lead list/detail/create/update and action endpoints, serializers, filters, and tests for validation, role enforcement, cross-org isolation, executive assignment scope, and service-generated history. Ensure admin mutations have matching history tests.
7. Add one React API client configured only by `VITE_API_BASE_URL`; no per-page ad-hoc networking. Replace fake login and the lead-related localStorage/mock paths with server state, an explicit initial loading state, a genuine empty state, and visible request/validation errors. Retain only intentionally local appearance preferences.
8. Keep the existing lead list/detail/edit/assignment/stage/call/note/follow-up UI design. Adapt its components to asynchronous actions and server pagination/errors. Export or otherwise preserve existing browser-local lead data before stopping mock fallbacks.
9. Run `python manage.py check`, `python manage.py test`, and `npm run build`; add tests for API/admin parity and cross-organization denial. Provide manual steps for creating an organization/admin, creating users and leads in Django admin, and validating each role in React. Stop at this milestone for review.

### Step 3 — remaining modules, one tested module at a time

Implement and validate in dependency order: packages and supplier/hotel lookups; itineraries; quotations; booking conversion and payments/invoices; tasks; inbox/message persistence; campaigns; team; dashboard/reports; settings/audit. For each, reconcile the TypeScript model before changing UI wiring, use server-side `Decimal` for money, enforce organization scope, preserve relationships, and run the requested Django checks/tests and frontend build before starting the next module. Add a database uniqueness invariant and a concurrency test for one booking per quotation.

### Step 4 — Meta-only provider scaffolding

Create a separate integrations app with provider interfaces/stubs only, `Not Configured` status when credentials are absent, environment placeholders (`META_APP_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`), webhook verification/signature tests, external-ID deduplication, and integration logs. No live platform API calls without a separate explicit approval.

### Step 5 — production readiness

Move all secrets and environment-specific values to validated settings; default `DEBUG=False`; configure explicit `ALLOWED_HOSTS`, CORS/CSRF origins and secure cookie settings; add rate limiting, PostgreSQL deployment settings, Gunicorn/static-file serving, health checks, and deployment/backup/migration documentation. Add deployment-oriented checks and test the configuration without real provider secrets.

## Step 1 completion

The requested source audit and implementation plan were documented here before Step 2 approval. The following update records the approved Step 2 work; the tables above remain the Step 1 baseline, not a description of the current code.

## Step 2 implementation update

### Implemented

- Django now serves JWT authentication and the organization-scoped lead API under `/api/v1/`. The React API client uses `VITE_API_BASE_URL`, keeps the access token in memory, and uses an HttpOnly refresh cookie. Missing API configuration and request failures are surfaced rather than replaced with mock leads.
- The lead workflow is live in React: list, details, create/edit, assignment, stage change, call/note and other supported activity logging, follow-up, and archive. Options for sources, stages, campaigns, packages, and assignees are read from the backend. No lead localStorage fallback or mock seeding is used by the active lead state.
- Django roles are Admin, Sales Manager, and Sales Executive. API access is organization-scoped; executives are additionally restricted to assigned leads. Assignment is restricted to active, linked Sales Executives in that same organization.
- A shared lead service handles create/update, assignment, stage changes, activity logging, follow-up, and archive. The Django Admin lead save and bulk actions use those services and retain activity history.
- Django Admin supports creating users with hashed passwords and a Consultant profile/role, and creating/managing manual leads. Creating an organization seeds its source/stage lookups. The React lead UI displays loading, empty, and error states. Mock inbound campaign actions are disabled/not configured.
- The root `.env.example`, root README, and backend README now describe API setup and milestone boundaries.

### Still pending / risks

- Step 3 has not started: packages, quotations, bookings, payments, tasks, inbox, campaigns, team, dashboard/reports, and CRM settings still use local/mock data. Do not treat those records as shared or authoritative.
- Theme and sidebar preferences and the remembered email remain browser-local. Old lead records in browser localStorage are not imported, reconciled, or deleted; the live workflow ignores them. Back up/export before any future cleanup or import.
- Step 4 Meta provider stubs/webhooks and Step 5 production readiness have not been implemented. Current Django settings are development settings; do not deploy them as-is.
- Runtime mismatch remains: the supplied runserver output showed Django 6.0.2 while `requirements.txt` pins Django `>=5.2,<5.3`. Use the project dependency range for this milestone and resolve the intended supported runtime before deployment.
- The local SQLite database has been migrated for development only. No production database was accessed or changed.

### Manual verification

1. Start Django and open `/admin/`; create an organization as the initial superuser.
2. In Admin Users, create an Admin user with an active Consultant profile in that organization; create a manager and active executives the same way, assigning each the intended role.
3. In Admin Leads, create a manual lead and verify it appears in the lead activity history. Use the Admin bulk actions to assign or change stage and confirm the timeline records each change.
4. Configure `VITE_API_BASE_URL`, start React, and sign in with the created user's email/password. Create and edit a lead; test assignment, stage changes, call/note logging, and follow-up.
5. Verify the manager can see organization leads and assign only valid same-organization active executives. Verify an executive sees only assigned leads and cannot assign leads.
6. Create a second organization and verify its users cannot see the first organization's leads or options.

Automated validation for this Step 2 state: `py manage.py check` passed; `py manage.py makemigrations --check --dry-run` reported no changes; `py manage.py test` passed all 22 tests; `npm run check` passed; and `npm run build` succeeded. Vite emitted its existing non-blocking warning that some generated chunks exceed 500 kB.
