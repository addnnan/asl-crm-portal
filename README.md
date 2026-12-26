# ClearSight Travel CRM — Tour & Travel Agency Lead & Booking Management System

ClearSight Travel CRM is a React application for a tour and travel agency. The lead workflow is connected to the Django API; remaining CRM modules are still in staged development.

> **Integration status:** Login and lead list/detail/create/edit, assignment, stage changes, activity logging, follow-ups, and archive use Django under `/api/v1/`. Lead data has no mock fallback. Packages, quotations, bookings, payments, tasks, inbox, campaigns, team, dashboard/reports, and CRM settings remain local/mock-backed for Step 3. Meta integrations are not configured. See [backend setup](./backend/README.md) for running Django and creating organization users and leads.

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
9. [Demo Login Credentials](#9-demo-login-credentials)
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
- **Role-Based Access:** Admin, Sales Manager, and Sales Executive permissions for the live lead API are enforced by Django.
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
| **Persistence** | Django API for authentication and leads; browser `localStorage` for remaining prototype modules and appearance preferences |

---

## 2. Installation & Setup

### Prerequisites
- **Node.js** `v18+` (tested with Node `v24.22.0`)
- **npm** `v9+` (tested with npm `11.19.1`)

### Environment Configuration
The live lead workflow requires the Django backend. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend origin (for local development, `http://localhost:8000`). The app reports an error if the variable is missing; it does not switch to demo leads.

### Installation & Running Locally

1. **Clone the repository** and navigate to the project directory:
   ```bash
   git clone <your-repository-url>
   cd Case-Flow-Manager
   ```

2. **Configure the API URL and install dependencies:**
   ```powershell
   copy .env.example .env.local
   npm install
   ```
   Edit `.env.local` and set `VITE_API_BASE_URL=http://localhost:8000`.

3. **Start Django and then the development server:** Follow [backend setup](./backend/README.md) to migrate the local database, create an organization and CRM admin user, then start Django. In another terminal:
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
├── package.json                      # Frontend-only dependencies and Vite scripts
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
    │   ├── AuthContext.tsx           # Mock authentication, Remember Me, role permissions, demo role switcher
    │   └── CrmContext.tsx            # Centralized CRM state & actions (leads, packages, quotes, bookings, tasks, inbox)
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
    │   ├── mockUsers.ts              # Legacy local team-profile seed for the prototype Team module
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

The live lead API enforces these permissions on the Django backend. UI-only permissions for modules not yet integrated are not security controls.

| Capability | Admin | Sales Manager | Sales Executive |
| :--- | :---: | :---: | :---: |
| View leads in the organization | Yes | Yes | Assigned leads only |
| Create / Edit leads, move stages, log activities, schedule follow-ups | Yes | Yes | Assigned leads only |
| Assign / Reassign leads to an active same-organization executive | Yes | Yes | No |
| Archive leads | Yes | No | No |
| Manage organization users and roles in Django Admin | Yes | No | No |

---

## 5. Complete Lead Management Workflow

1. **Manual lead capture:** An authorized user creates a lead from the lead list or Django Admin. Sources, stages, campaigns, packages, and valid assignees are supplied by the backend. Meta intake buttons are disabled; packages are not yet an integrated module.

2. **Assignment:** Admins and managers assign leads from the lead UI or Django Admin to an active executive in their organization. Executives cannot assign leads.

3. **Activity and stages:** Authorized lead users log calls, notes, and supported interactions in Lead Details. Stage changes and follow-ups are saved to Django and appear in the lead history. The Inbox is still simulated and is not part of this live workflow.

4. **Follow-ups:** Users schedule follow-ups from Lead Details. These are stored in the lead workflow history; the separate Tasks module remains local/mock-backed.

Quotations, booking conversion, payments, and the rest of the business modules are pending Step 3 and must not be treated as server-backed.

---

## 6. Role-Based Workflow

| Role | Primary Workflow Responsibilities |
| :--- | :--- |
| **Sales Executive (Travel Consultant)** | Views assigned leads; edits them, changes stages, logs interactions, and schedules follow-ups. Cannot assign/archive or manage team/settings. |
| **Sales Manager (Holidays Head)** | Works all organization leads and assigns them to active same-organization executives. |
| **Admin (Agency Director)** | Works organization leads and manages organization users in Django Admin. Lead archive is Admin-only. |

---

## 7. Application Modules

| Module | Route | Key Capabilities |
| :--- | :--- | :--- |
| **Login** | `/login` | Backend email/password login, Remember Me email preference, and appearance toggle. No demo credential cards or password-reset simulation. |
| **Dashboard** | `/` | KPI cards (Total Enquiries, New Today, Contacted, Active Quotes, Confirmed Bookings, Booked Revenue, Conversion Rate), 14-day acquisition trend chart, source donut chart, top destinations chart, pipeline stage chart, consultant performance bars, recent enquiries, and activity feed. |
| **Travel Enquiries (Leads)** | `/leads` | Backend-backed search and filters, sorting, pagination, lead creation/editing, assignment, archive permissions, and CSV export. |
| **Enquiry Details** | `/leads/:id` | Backend-backed lead profile, status/assignee controls, Activity Timeline, call/note and interaction logger, and follow-up scheduler. Quote/booking actions are not part of this milestone. |
| **Enquiry Pipeline** | `/pipeline` | 8-column Kanban board (`New Enquiry` through `Booked` & `Lost`) with stage totals, HTML5 drag-and-drop, card move menu, filters, and Quick Inspection side drawer. |
| **Traveller Inbox** | `/inbox` | Simulated WhatsApp Business & Facebook Messenger workspace with channel/unread filters, search, message history bubbles, quick replies, message composer, and traveler context sidebar. |
| **Tour Packages** | `/packages` | Browse domestic & international itineraries (Kashmir, Gulmarg, Pahalgam, Ladakh, Goa, Dubai, Kerala, Manali, Bali, Singapore, Andaman, Rajasthan), filter by region/trip type, toggle active status, add/edit packages, and launch Quote/Enquiry modals. |
| **Travel Quotations** | `/quotations` | Quote KPIs, search & status filter, pagination, itemized quote breakdown preview, Draft → Sent status updates, and direct **Convert to Booking** workflow. |
| **Confirmed Bookings** | `/bookings` | Active booking & revenue KPIs, payment/booking status filters, pagination, **Record Payment** modal, **Issue Vouchers** action, and booking details modal. |
| **Follow-ups & Tasks** | `/tasks` | Overdue/Upcoming/Completed/Reminders KPIs, tab & priority/assignee filters, search, pagination, task creation/editing, simulated reminder toast trigger, and completion toggle. |
| **Campaigns & Sources** | `/campaigns` | Prototype campaign KPIs and placeholder integrations; simulated incoming lead actions are disabled/not configured. |
| **Team Management** | `/team` | Prototype local team screen. Create/manage live CRM users and roles in Django Admin. |
| **Reports & Analytics** | `/reports` | Date-range (`7d`, `30d`, `90d`, `All`) & source filters, conversion funnel, source performance, monthly trends, status distribution, destination performance chart, consultant & campaign tables, and CSV export. |
| **Settings** | `/settings` | 7 tabs: Profile, General (including **Appearance Theme** & **Sidebar Width**), Lead Statuses, Lead Sources, Notifications, Team Roles matrix, Integration Placeholders, plus **Reset Demo Data**. |

---

## 8. Data Management & Limitations

### Remaining prototype data
The following non-lead modules still seed local data:
- **12** tour packages (`src/data/mockPackages.ts`)
- **10** quotations (`src/data/mockQuotations.ts`)
- **7** confirmed bookings (`src/data/mockBookings.ts`)
- **18** follow-up tasks (`src/data/mockTasks.ts`)
- **8** marketing campaigns (`src/data/mockCampaigns.ts`)
- **8** WhatsApp/Messenger conversations (`src/data/mockConversations.ts`)
- **7** team members (`6` active, `1` inactive in `src/data/mockUsers.ts`)

The live lead workflow is served by Django and is shared by signed-in users according to organization and role. Authentication tokens are not stored in localStorage; the refresh token is an HttpOnly cookie and the access token is held in memory. The remembered login email and appearance preferences remain browser-local. Other business modules listed above still use browser storage and are not yet authoritative server data. Do not rely on their local values as shared CRM records.

Facebook Lead Ads, Facebook Messenger, WhatsApp Business API, and reminders are not live integrations. Legacy credentials in old mock files are not valid; create real users in Django Admin.

---

## 9. Remaining milestones

- **Step 3:** Connect the remaining modules one at a time, with tests before starting the next.
- **Step 4:** Add Meta provider stubs and webhook verification without making live provider calls.
- **Step 5:** Production settings, deployment, PostgreSQL, static files, HTTPS, and operational hardening.
- **PDF Quotation & Hotel Voucher Generation:** Generate downloadable branded PDF itineraries, itemized quotes, and hotel/flight vouchers for confirmed bookings.
- **Payment Gateway & Automated Reminders:** Integrate payment links (Razorpay/Stripe) for booking advances and trigger scheduled WhatsApp/email reminders for follow-ups and balance due dates.
