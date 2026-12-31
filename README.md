# ClearSight Travel CRM — Tour & Travel Agency Lead & Booking Management System

ClearSight Travel CRM is a React application for a tour and travel agency. Authentication and the lead workflow use the Django REST API; other CRM modules are still prototype features.

> **Integration status:** Leads, lead options, login, and session refresh use Django under `/api/v1/`. Packages, quotations, bookings, tasks, inbox, campaigns, team, reports, and settings remain mock/localStorage-backed. Meta integrations are UI placeholders.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Installation & Setup](#2-installation--setup)
3. [Project Structure](#3-project-structure)
4. [User Roles & Permissions](#4-user-roles--permissions)
5. [Complete Lead Management Workflow](#5-complete-lead-management-workflow)
6. [Role-Based Workflow](#6-role-based-workflow)
7. [Application Modules](#7-application-modules)
8. [Data Management & Limitations](#8-data-management--limitations)
9. [Authentication](#9-authentication)
10. [Future Improvements](#10-future-improvements)

---

## 1. Project Overview

### Purpose
Travel agencies receive enquiries from multiple channels—Facebook Lead Ads, WhatsApp Business chats, website itinerary forms, and direct phone/walk-in referrals. ClearSight Travel CRM centralizes these enquiries so travel consultants and managers can track traveler requirements, build itemized quotes, schedule follow-ups, and convert enquiries into confirmed bookings without losing travel context.

### Key Features
- **Travel-Specific Enquiry Capture:** Tracks customer name, phone, WhatsApp, email, destination (Kashmir, Pahalgam, Gulmarg, Ladakh, Goa, Dubai, Kerala, Manali, Bali, Singapore, Andaman, Jaipur & Udaipur), departure city, travel start/end dates, adults/children count, trip type (`Family`, `Honeymoon`, `Solo`, `Group`, `Corporate`), hotel preference, budget, and follow-up date.
- **8-Stage Visual Sales Pipeline:** Drag-and-drop Kanban board (`New Enquiry` → `Contacted` → `Interested` → `Qualified` → `Quote Sent` → `Negotiation` → `Booked` → `Lost`) with quick side-drawer inspection.
- **Tour Packages, Quotations & Bookings:** Manage curated domestic and international packages, create itemized travel quotes, and convert enquiries or accepted quotes into confirmed bookings while carrying forward all customer and travel details.
- **Simulated Omnichannel Inbox:** Local frontend simulation of WhatsApp Business and Facebook Messenger conversations with unread counters, quick replies, and traveler context.
- **Role-Based Access:** Django enforces organization and role permissions for the live lead API. UI permissions for mock-backed modules are not security controls.
- **Dark & Light Mode + Responsive Sidebar:** Persistent Dark/Light theme toggle and a configurable sidebar (`Full Width` or `Compact` icons-only mode with smooth hover expansion).
- **Skeleton Loaders, Search, Filters, Sorting, Pagination & CSV Export:** Built across tables and dashboards for a production-like SaaS UX.

### Technologies Used
| Category | Technology |
| :--- | :--- |
| **Framework** | React 18 (`react`, `react-dom`) |
| **Language** | TypeScript (`5.6.3`) |
| **Build Tool** | Vite (`7.3.0`) |
| **Routing** | React Router DOM (`6.28.0`) |
| **Styling** | Tailwind CSS (`3.4.17`), `tailwindcss-animate`, `class-variance-authority` |
| **UI Components** | Radix UI primitives (shadcn/ui components in `src/components/ui/`) |
| **Charts** | Recharts (`2.15.2`) |
| **Forms & Validation** | React Hook Form (`7.55.0`), Zod (`3.24.2`), `@hookform/resolvers` |
| **Icons & Dates** | Lucide React (`0.453.0`), `date-fns` (`3.6.0`) |
| **Persistence** | Django API for authentication and leads; browser `localStorage` for prototype modules and preferences |

---

## 2. Installation & Setup

### Prerequisites
- **Node.js** `v18+` (tested with Node `v24.22.0`)
- **npm** `v9+` (tested with npm `11.19.1`)

### Environment Configuration
The live login and lead workflow require the Django backend. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend origin. For local development, use `http://localhost:8000`. `.env.local` is ignored by Git; do not commit credentials.

### Installation & Running Locally

1. **Start the backend** by following its README. Create an organization and an active CRM user with a Consultant profile in Django Admin.

2. **Configure the API URL** from the frontend project directory:
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Confirm `.env.local` contains `VITE_API_BASE_URL=http://localhost:8000`.

3. **Install frontend dependencies:**
   ```bash
   npm install
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   The Vite dev server starts at **`http://localhost:5173`**.

> **Windows PowerShell Note:** If script execution is disabled (`npm.ps1 cannot be loaded`), run `npm.cmd install` and `npm.cmd run dev` instead of `npm`.

### Available Scripts
| Command | Script | Description |
| :--- | :--- | :--- |
| `npm run dev` | `vite` | Starts the Vite development server on port `5173`. |
| `npm run build` | `vite build` | Bundles the production React app into `dist/`. |
| `npm run preview` | `vite preview` | Previews the built `dist/` bundle locally. |
| `npm run check` | `tsc --noEmit` | Runs TypeScript static type-checking across `src/`. |

---

## 3. Project Structure

```text
Case-Flow-Manager/
├── index.html                        # HTML entry point + pre-paint theme loader script
├── package.json                      # Frontend dependencies and Vite scripts
├── tailwind.config.ts                # Tailwind theme tokens, darkMode: "class", custom colors
├── tsconfig.json                     # TypeScript configuration (@/* path alias -> ./src/*)
├── vite.config.ts                    # Vite config (port 5173, @ alias, dist output)
├── public/
│   └── favicon.png                   # App favicon
└── src/
    ├── main.tsx                      # React root mount
    ├── App.tsx                       # Providers (Theme, Auth, CRM, Tooltip) & React Router routes
    ├── index.css                     # Light (:root) & Dark (.dark) CSS variables + utility classes
    ├── types/
    │   └── crm.ts                    # Domain TypeScript interfaces (Lead, TourPackage, Quotation, Booking, Task, etc.)
    ├── utils/
    │   ├── storage.ts                # Versioned localStorage helpers (clearsight_travel_crm_v1_*)
    │   └── crmHelpers.ts             # Pipeline stages, destinations, currency/pax formatters, CSV exporter
    ├── context/
    │   ├── ThemeContext.tsx          # Dark/Light theme & Full/Compact sidebar mode state + persistence
    │   ├── AuthContext.tsx           # Django JWT authentication and UI role permissions
    │   └── CrmContext.tsx            # API-backed lead workflow; other modules remain local prototype state
    ├── hooks/
    │   ├── useSimulatedLoading.ts    # Simulated loading delay hook to demonstrate skeleton states
    │   ├── use-mobile.tsx            # Mobile viewport breakpoint hook
    │   └── use-toast.ts              # Toast notification hook
    ├── data/
    │   ├── mockLeads.ts              # 48 travel enquiries across Kashmir, Gulmarg, Pahalgam, Ladakh, Goa, Dubai, etc.
    │   ├── mockPackages.ts           # 12 domestic and international tour packages
    │   ├── mockQuotations.ts         # 10 itemized travel quotations
    │   ├── mockBookings.ts           # 7 confirmed bookings with payment & voucher states
    │   ├── mockTasks.ts              # 18 follow-up tasks (overdue, upcoming, completed)
    │   ├── mockCampaigns.ts          # 8 Facebook, WhatsApp, Website, and Manual marketing campaigns
    │   ├── mockConversations.ts      # 8 simulated WhatsApp & Facebook Messenger conversation threads
    │   ├── mockUsers.ts              # Legacy prototype team data; not used for API login
    │   └── mockSettings.ts           # Default workspace settings, currency (INR), stages, & integration placeholders
    ├── components/
    │   ├── common/                   # ConfirmDialog, DataPagination, EmptyState, Skeletons, StatusBadge
    │   ├── dashboard/                # DashboardCharts (Recharts acquisition, source, destination & stage charts)
    │   ├── layout/                   # AppLayout, AppSidebar, TopNavbar
    │   ├── leads/                    # LeadFormModal, LeadQuickDrawer, ConvertToBookingModal
    │   ├── quotations/               # QuotationFormModal
    │   ├── tasks/                    # TaskFormModal
    │   └── ui/                       # Reusable Radix/shadcn UI primitives
    └── pages/                        # All application route pages (Login, Dashboard, Leads, LeadDetail, Pipeline, etc.)
```

---

## 4. User Roles & Permissions

Django enforces organization and role permissions for API-backed lead operations. The UI permission matrix still describes prototype-only modules; it is not a security boundary for those modules.

| Capability | Admin | Sales Manager | Sales Executive |
| :--- | :---: | :---: | :---: |
| View Dashboard & Enquiries | Yes | Yes | Yes |
| Create / Edit Enquiries & Log Notes/Calls | Yes | Yes | Yes |
| Move Pipeline Stages & Reply in Inbox | Yes | Yes | Yes |
| Create Tour Packages, Quotations & Bookings | Yes | Yes | Yes |
| Assign / Reassign Enquiries Across Team (`assign_leads`) | Yes | Yes | No |
| Manage Campaigns & Export Reports (`manage_campaigns`, `export_reports`) | Yes | Yes | No |
| Bulk Delete Enquiries (`bulk_delete_leads`) | Yes | No | No |
| Add / Edit / Deactivate Team Members (`manage_team`) | Yes | No | No |
| General CRM & System Settings (`manage_settings_system`) | Yes | No | No |

> Manage account roles in Django Admin. The frontend does not provide a role switcher for API-backed lead access.

---

## 5. Complete Lead Management Workflow

1. **Enquiry Capture (Inbound & Manual):**
   - **Manual Entry:** Consultants or managers click **Add Enquiry** (in the Top Navbar or Enquiries Queue) to enter customer name, phone, WhatsApp, email, destination, departure city, travel dates, adults/children, trip type, hotel preference, budget, interested package, source, campaign, priority, and follow-up date.
   - **Facebook Lead Ads & WhatsApp Business (Simulated):** On the **Campaigns & Lead Sources** page (`/campaigns`), clicking **Simulate Incoming FB Lead** or **Simulate WhatsApp Inquiry** generates a realistic travel enquiry and adds it directly to the Enquiries Queue (auto-assigning to an active Sales Executive if enabled in Settings).
   - **From a Tour Package:** Clicking **Enquiry** on any package card in `/packages` opens the enquiry modal pre-filled with that package and destination.

2. **Assignment to Travel Consultants:**
   - Enquiries can be assigned during creation, reassigned individually in **Lead Details** (`/leads/:id`) or the **Pipeline Quick Drawer**, bulk-assigned from **Travel Enquiries** (`/leads`), or assigned directly from **Team Management** (`/team`).

3. **Customer Outreach & Requirement Gathering:**
   - Consultants contact customers via phone, WhatsApp, or email and log interactions in **Lead Details → Notes & Outreach** (which updates the `lastContactedAt` timestamp and moves `New Enquiry` leads to `Contacted`), or reply inside the simulated **Traveller Inbox** (`/inbox`).
   - As requirements (dates, pax, hotel tier, budget) are confirmed, the enquiry progresses through `Contacted` → `Interested` → `Qualified` on the **Enquiry Pipeline** (`/pipeline`) via drag-and-drop or the stage menu.

4. **Sharing Packages & Itemized Quotations:**
   - Consultants open **Create Quote** from an Enquiry profile, the **Tour Packages** page, or **Quotations** (`/quotations`).
   - Selecting an enquiry auto-fills customer details, destination, dates, pax, trip type, and hotel preference; selecting a Tour Package computes base pricing. Consultants add flights/transfers, taxes, and discounts to save a `Draft` or `Sent` quotation (`#QT-2001`, etc.), automatically moving early-stage enquiries to `Quote Sent`.

5. **Follow-ups & Reminders:**
   - Consultants schedule follow-ups (`Call`, `WhatsApp`, `Email`, `Quote Follow-up`, `Itinerary Review`, `Payment Reminder`, `Visa / Docs`) from Lead Details or the **Follow-ups & Tasks** page (`/tasks`).
   - Overdue tasks appear in the sidebar badge and top-right notification bell popover; completing a task updates statistics and logs completion on the enquiry's activity timeline.

6. **Converting Enquiries into Confirmed Bookings:**
   - Clicking **Convert to Booking** (from **Lead Details**, **Enquiries Queue Actions**, **Pipeline Quick Drawer**, or an existing **Quotation**) opens the pre-filled **Convert Enquiry to Confirmed Booking** modal.
   - Customer contact info (`name`, `phone`, `whatsapp`, `email`) and travel details (`destination`, `departureCity`, `packageTitle`, `travelStartDate`, `travelEndDate`, `adults`, `children`, `tripType`, `hotelPreference`, `totalAmount`) carry forward automatically.
   - Confirming creates a new booking (`#BK-3008`, etc.) in `/bookings`, calculates payment status (`Pending`, `Partial`, `Paid`), marks any linked quotation as `Accepted`, updates the enquiry status to `Booked` (`converted`), increments campaign/package counts, and records the conversion on the enquiry's timeline.

---

## 6. Role-Based Workflow

| Role | Primary Workflow Responsibilities |
| :--- | :--- |
| **Sales Executive (Travel Consultant)** | Picks up assigned enquiries, communicates via Inbox/calls, collects travel dates/pax/hotel preferences, logs notes, schedules follow-ups, sends quotes, and converts closed enquiries to bookings. |
| **Sales Manager (Holidays Head)** | Monitors Dashboard & Reports, tracks pipeline bottlenecks, assigns unassigned or bulk enquiries across consultants, manages campaigns, and reviews quotation/booking revenue. |
| **Admin (Agency Director)** | Oversees all operations, adds/edits/deactivates team members, configures general CRM settings (workspace name, currency, timezone, auto-assignment, lead sources, integration placeholders), and performs bulk deletions or demo resets. |

---

## 7. Application Modules

| Module | Route | Key Capabilities |
| :--- | :--- | :--- |
| **Login** | `/login` | Email/password validation, show/hide password, Remember Me, Forgot Password simulation, Dark/Light toggle, and 1-click demo credential cards. |
| **Dashboard** | `/` | KPI cards (Total Enquiries, New Today, Contacted, Active Quotes, Confirmed Bookings, Booked Revenue, Conversion Rate), 14-day acquisition trend chart, source donut chart, top destinations chart, pipeline stage chart, consultant performance bars, recent enquiries, and activity feed. |
| **Travel Enquiries (Leads)** | `/leads` | Search, multi-filtering (Destination, Status, Trip Type, Source, Consultant, Travel Date Range), column sorting, configurable pagination (`10`/`20`/`50`), bulk status/assignment/delete, CSV export, and Add/Edit Enquiry modal. |
| **Enquiry Details** | `/leads/:id` | Full traveler & itinerary profile, status/consultant controls, quick **Create Quote** & **Convert to Booking** buttons, Mark Lost modal, Activity Timeline, Notes & Interaction logger, linked Quotes/Bookings tab, and Follow-up scheduler. |
| **Enquiry Pipeline** | `/pipeline` | 8-column Kanban board (`New Enquiry` through `Booked` & `Lost`) with stage totals, HTML5 drag-and-drop, card move menu, filters, and Quick Inspection side drawer. |
| **Traveller Inbox** | `/inbox` | Simulated WhatsApp Business & Facebook Messenger workspace with channel/unread filters, search, message history bubbles, quick replies, message composer, and traveler context sidebar. |
| **Tour Packages** | `/packages` | Browse domestic & international itineraries (Kashmir, Gulmarg, Pahalgam, Ladakh, Goa, Dubai, Kerala, Manali, Bali, Singapore, Andaman, Rajasthan), filter by region/trip type, toggle active status, add/edit packages, and launch Quote/Enquiry modals. |
| **Travel Quotations** | `/quotations` | Quote KPIs, search & status filter, pagination, itemized quote breakdown preview, Draft → Sent status updates, and direct **Convert to Booking** workflow. |
| **Confirmed Bookings** | `/bookings` | Active booking & revenue KPIs, payment/booking status filters, pagination, **Record Payment** modal, **Issue Vouchers** action, and booking details modal. |
| **Follow-ups & Tasks** | `/tasks` | Overdue/Upcoming/Completed/Reminders KPIs, tab & priority/assignee filters, search, pagination, task creation/editing, simulated reminder toast trigger, and completion toggle. |
| **Campaigns & Sources** | `/campaigns` | Facebook Lead Ads & WhatsApp Business API placeholder integration cards (with simulated incoming lead buttons), campaign KPIs, active/pause toggles, and campaign creation. |
| **Team Management** | `/team` | Consultant directory, role badges, live assigned/booked/revenue metrics, active/inactive toggle, Add/Edit member modal, and direct **Assign Leads** modal. |
| **Reports & Analytics** | `/reports` | Date-range (`7d`, `30d`, `90d`, `All`) & source filters, conversion funnel, source performance, monthly trends, status distribution, destination performance chart, consultant & campaign tables, and CSV export. |
| **Settings** | `/settings` | 7 tabs: Profile, General (including **Appearance Theme** & **Sidebar Width**), Lead Statuses, Lead Sources, Notifications, Team Roles matrix, Integration Placeholders, plus **Reset Demo Data**. |

---

## 8. Data Management & Limitations

### Initial Mock Dataset
On first launch, the application seeds:
- **48** travel enquiries (`src/data/mockLeads.ts`)
- **12** tour packages (`src/data/mockPackages.ts`)
- **10** quotations (`src/data/mockQuotations.ts`)
- **7** confirmed bookings (`src/data/mockBookings.ts`)
- **18** follow-up tasks (`src/data/mockTasks.ts`)
- **8** marketing campaigns (`src/data/mockCampaigns.ts`)
- **8** WhatsApp/Messenger conversations (`src/data/mockConversations.ts`)
- **7** team members (`6` active, `1` inactive in `src/data/mockUsers.ts`)

### LocalStorage and API data
Lead records and authentication are not read from or written to localStorage. The access token stays in memory and the refresh token is an HttpOnly cookie. Mock-backed CRM modules and UI preferences persist in the browser; clearing site data resets those prototype changes.

### Mock-backed features
- Packages, quotations, bookings, payments, tasks, inbox, campaigns, team administration, dashboards/reports, and CRM settings are still local prototype data; they are not synchronized with Django.
- Facebook Lead Ads, Messenger, WhatsApp messaging, password recovery, and task reminders are UI simulations only.

---

## 9. Authentication

There are no frontend demo accounts. Create a Django user with a unique email and an active Consultant profile linked to an organization in Django Admin, then sign in with that account. The frontend does not fall back to mock leads when the API is unavailable.

---

## 10. Future Improvements

- **Complete backend integration:** Connect the remaining CRM modules to the Django REST API and PostgreSQL with server-enforced permissions.
- **Meta Facebook Lead Ads Webhook:** Subscribe to Meta Graph API `leadgen` webhooks to ingest real-time Facebook Lead Form submissions directly into the Enquiries Queue.
- **WhatsApp Business Cloud API & Messenger Integration:** Replace simulated inbox threads with live two-way messaging, template messages, and delivery receipts via Meta Cloud APIs.
- **PDF Quotation & Hotel Voucher Generation:** Generate downloadable branded PDF itineraries, itemized quotes, and hotel/flight vouchers for confirmed bookings.
- **Payment Gateway & Automated Reminders:** Integrate payment links (Razorpay/Stripe) for booking advances and trigger scheduled WhatsApp/email reminders for follow-ups and balance due dates.
