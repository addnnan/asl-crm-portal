# CRM domain development

This is an incomplete backend foundation. It contains the Django domain model, serializers and business services for leads, customers, tasks, stages and deals. No HTTP routes or live integrations are exposed. The frontend remains unchanged and still uses local storage.

## Local setup

Install Python 3.12 or newer, then from this directory run

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py test
```

SQLite is the local default. To use PostgreSQL for domain development, set POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_HOST and POSTGRES_PORT in the environment before running commands. Set DJANGO_SECRET_KEY in the environment. The settings are for local domain development and do not constitute a deployable web service.

## Structure

Organization owns consultants, sources, stages, customers, leads, activities, tasks and deals. Leads reference their source, stage, optional customer and consultant. Activities and tasks reference leads. Deals reference leads and stages. The ingestion service accepts a source-scoped external ID and preserves metadata. Conversion creates a customer in a transaction and records an activity. Reporting queries stored records.

## Remaining work

HTTP routes, full frontend field mapping, travel documents, admin, account integration, access controls, webhook processing and Meta providers remain unimplemented. Do not deploy this foundation as a shared CRM. See ../docs/backend-audit.md for the proposed resource map. No Meta credentials or live connections are configured.

Official references include [Lead Ads](https://developers.facebook.com/docs/marketing-api/guides/lead-ads/retrieving/), [Instagram Messaging](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/) and [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/).


## Synthetic lead examples

Create an organization, source and stage using the Django shell. From backend run

~~~powershell
python manage.py shell -c "from crm.models import Organization, LeadSource, PipelineStage; o=Organization.objects.create(name='Demo'); LeadSource.objects.create(organization=o,key='demo',label='Demo'); PipelineStage.objects.create(organization=o,key='new',label='New'); print(o.pk)"
~~~

Use the printed organization ID in the following command.

~~~powershell
python manage.py simulate_lead --organization <UUID> --source demo --stage new --channel facebook --sample-id example-1
~~~

The supported channels are facebook, instagram and whatsapp. Repeating the same sample ID and channel under the same source returns the existing lead. These examples do not contact Meta or simulate message delivery.

## Travel operations foundation

The domain also includes tour packages, itineraries with ordered days, quotations, bookings, suppliers, hotels, vouchers, campaigns, invoices, invoice lines and payments. The booking service converts accepted quotations once. Invoice services calculate totals using decimal arithmetic and record payments up to the outstanding balance.

These models and serializers are a foundation. Travel document editing, complete frontend field mapping, HTTP routes and operational workflows are still incomplete. The invoice calculation uses tax on the subtotal before discount. Confirm this convention against the business's accounting requirements before use.
