# CRM repository audit and backend plan

Branch observed: addition/backend. Existing package-lock.json modification belongs to the working tree and is preserved. The CRM is a nested Git repository. The surrounding directory belongs to a different Git root.

## Findings

React 18, Vite, TypeScript, React Router, Radix UI, Tailwind and Recharts. App.tsx defines routes, AppSidebar groups navigation and gates optional modules, and CrmContext owns mutable state backed by local storage. src/types/crm.ts defines the record shapes. src/data/mock*.ts supplies initial data. No Django or other server application was found. The UI currently has no live CRM API client. Changes to the frontend will be needed later to replace context mutations and local storage with asynchronous requests and adapt identifiers and errors. The frontend remains untouched in this contribution.

## Screen inventory

Screen | Display and actions | Stored data and relationships | Proposed API resource
---|---|---|---
Dashboard / | KPI cards, charts and recent records | leads, bookings, quotations, team | dashboard/
Leads /leads | Search, filter destination, trip, status and source, create, bulk assign/status/delete | Lead linked to source, status, customer, consultant, package | leads/
Lead detail /leads/:id | Edit, notes, interactions, follow-up, mark lost, quote and book | LeadNote, Activity, Task and related documents | leads/{id}/, leads/{id}/notes/, leads/{id}/activities/, leads/{id}/convert/
Customers /customers | Search, consent filter, add/edit profile | Customer, contacts, related leads and activities | customers/, contacts/
Pipeline /pipeline | Stage columns, source and consultant filters, move leads | ordered stage configuration and leads | stages/, leads/{id}/
Inbox /inbox | Search conversations, read, simulated replies and templates | Conversation belongs to lead, Message belongs to conversation | conversations/, messages/, templates/
Tasks /tasks | Search, filter assignee and priority, create, complete and delete | Task linked to lead and consultant | tasks/
Packages /packages | Search, region and trip filters, add/edit | TourPackage, lead reference | packages/
Itineraries /itineraries | Search, build and edit day plans, local AI simulation | Itinerary with ordered days and optional lead/customer | itineraries/
Quotations /quotations | Search, status filter, create, revise, preview and convert | Quotation linked to lead, itinerary, customer and package, costing | quotations/
Bookings /bookings | Search, status/payment filters, record payment and update operations | Booking linked to quote, lead, customer and supplier | bookings/
Vouchers /vouchers | Search, type filter, generate and delete | Voucher belongs to booking | vouchers/
Invoices /invoices | Search, status filter, create, record payment | Invoice, line items and receipts, optional booking/customer | invoices/, invoices/{id}/payments/
Suppliers /suppliers | Search and filter, edit suppliers and hotels | Supplier, HotelProperty with room rates | suppliers/, hotels/
Campaigns /campaigns | Search, source filter, create and update | Campaign linked to lead source | campaigns/
Team /team | Search and role filter, add/edit members | User profile and office | team/
Reports /reports | Date/source filters and charts | aggregates from leads, bookings and team | reports/
Audit /audit-log | Search and module filter | record event, actor and timestamp | audit-events/
Settings /settings | Edit workspace, sources, statuses, offices, destinations, tax, numbering, templates and notification preferences | organization settings and configurable lookup tables | settings/, sources/, stages/
Login /login | Login and reset UI | local demo user state | identity integration pending
Guide /how-it-works | Static guide and preview | bundled guide data | no API required

Notable dependencies include travel-specific fields, document numbering, nested day and line-item data, and local-only messaging and AI simulations. The frontend types restrict source and status values to unions even though settings suggest configurable values. New values will need an agreed frontend compatibility change. IDs and camelCase fields need mapping. Pagination must be adapted to current client-side lists. No live Meta connection exists.

## Architecture

Use a Django project under backend/ with a CRM domain app, relational records for leads, customers, stages, activities and tasks, and separate service functions for ingestion, conversion and analytics. PostgreSQL is the deployment database. Local tests may use SQLite. Keep business lookup values in the database. Proposed later modules cover travel documents, messaging and integrations. The API contract uses /api/v1/ and maps camelCase field names where possible. Organization ownership must be enforced by a separately implemented and verified access-control layer before any shared deployment.

Meta reference material: [Lead retrieval](https://developers.facebook.com/docs/marketing-api/guides/lead-ads/retrieving/), [Instagram Messaging](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/), [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/). Availability depends on the account, app authorization and platform policies. Live integrations are not connected.

