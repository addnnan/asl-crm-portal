import {
  CompanyProfileConfig,
  Invoice,
  Itinerary,
  Quotation,
  Voucher,
} from "@/types/crm";
import { formatCurrency, formatPax } from "./crmHelpers";

function escapeHtml(text: string | number | undefined | null): string {
  const s = text === null || text === undefined ? "" : String(text);
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openPrintDocument(title: string, bodyHtml: string, filenameHint: string) {
  const win = window.open("", "_blank", "width=920,height=780");
  if (!win) {
    // Fallback download HTML if popup is blocked
    const blob = new Blob(
      [
        `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body>${bodyHtml}</body></html>`,
      ],
      { type: "text/html;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filenameHint}.html`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  win.document.open();
  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 24px;
      font-size: 13px;
      line-height: 1.5;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 32px;
      box-shadow: 0 4px 24px rgba(15, 23, 42, 0.06);
    }
    .toolbar {
      max-width: 820px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn {
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 9px 16px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-outline {
      background: #fff;
      color: #0f172a;
      border: 1px solid #cbd5e1;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #2563eb;
      padding-bottom: 18px;
      margin-bottom: 22px;
      gap: 16px;
    }
    .brand h1 {
      margin: 0;
      font-size: 22px;
      color: #1e3a8a;
      letter-spacing: -0.02em;
    }
    .brand p {
      margin: 3px 0 0;
      color: #475569;
      font-size: 12px;
    }
    .doc-meta {
      text-align: right;
    }
    .doc-badge {
      display: inline-block;
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .doc-meta h2 {
      margin: 6px 0 2px;
      font-size: 18px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 20px;
    }
    .box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 14px;
    }
    .box-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748b;
      font-weight: 700;
      margin-bottom: 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      text-align: left;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 10px 12px;
      border-bottom: 1px solid #cbd5e1;
    }
    td {
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    .text-right { text-align: right; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .totals {
      width: 300px;
      margin-left: auto;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      background: #f8fafc;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 12px;
    }
    .totals-grand {
      border-top: 1px solid #cbd5e1;
      margin-top: 6px;
      padding-top: 8px;
      font-weight: 700;
      font-size: 15px;
      color: #1e3a8a;
    }
    .terms {
      margin-top: 24px;
      padding-top: 14px;
      border-top: 1px dashed #cbd5e1;
      font-size: 11px;
      color: #475569;
      white-space: pre-line;
    }
    .day-card {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 10px;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .sheet { box-shadow: none; border: none; padding: 12px; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn btn-outline" onclick="window.close()">Close</button>
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">${bodyHtml}</div>
</body>
</html>`);
  win.document.close();
}

function renderBrandHeader(
  company: CompanyProfileConfig | undefined,
  badge: string,
  docNumber: string,
  subLine: string,
) {
  const c = company || {
    companyName: "ASL Tours & Travels Pvt. Ltd.",
    tagline: "Curated Domestic & International Holiday Experiences",
    gstin: "27AABCA8942K1Z5",
    pan: "AABCA8942K",
    email: "bookings@asltours.in",
    phone: "+91 22 4890 7200",
    website: "https://www.asltours.in",
    address: "Suite 402, Skylark Chambers, Andheri East, Mumbai 400069",
    bankName: "HDFC Bank",
    bankAccount: "50200048291034",
    bankIfsc: "HDFC0000142",
  };
  return `
    <div class="header">
      <div class="brand">
        <h1>${escapeHtml(c.companyName)}</h1>
        <p>${escapeHtml(c.tagline)}</p>
        <p>${escapeHtml(c.address)}</p>
        <p>${escapeHtml(c.phone)} • ${escapeHtml(c.email)} • GSTIN: <span class="mono">${escapeHtml(c.gstin)}</span></p>
      </div>
      <div class="doc-meta">
        <span class="doc-badge">${escapeHtml(badge)}</span>
        <h2>${escapeHtml(docNumber)}</h2>
        <p style="margin:0;color:#64748b;font-size:12px;">${escapeHtml(subLine)}</p>
      </div>
    </div>
  `;
}

/**
 * Generates an ASL-branded customer quotation PDF preview/print window.
 * Internal costs, B2B vendor rates, and markup are strictly excluded.
 */
export function exportQuotationPdf(params: {
  quotation: Quotation;
  currency: string;
  company?: CompanyProfileConfig;
  terms?: string;
  itinerary?: Itinerary | null;
}) {
  const { quotation: q, currency, company, terms, itinerary } = params;

  const itineraryHtml = itinerary
    ? `<div style="margin-top:18px;">
         <div class="box-label" style="margin-bottom:8px;">Day-Wise Holiday Itinerary (${itinerary.durationNights}N / ${itinerary.durationDays}D)</div>
         ${itinerary.days
           .map(
             (d) => `<div class="day-card">
               <strong>Day ${d.dayNumber}: ${escapeHtml(d.title)}</strong>
               <div style="color:#475569;font-size:12px;margin-top:4px;">
                 Stay: <strong>${escapeHtml(d.hotelName)}</strong> • Meals: ${escapeHtml(d.mealPlan)} • Transfers: ${escapeHtml(d.transfers)}
               </div>
               ${
                 d.sightseeing.length > 0
                   ? `<div style="font-size:12px;margin-top:4px;">Sightseeing: ${escapeHtml(d.sightseeing.join(", "))}</div>`
                   : ""
               }
             </div>`,
           )
           .join("")}
       </div>`
    : "";

  const html = `
    ${renderBrandHeader(company, "Travel Quotation", `#${q.quoteNumber}`, `Valid Until: ${q.validUntil}`)}
    <div class="grid-2">
      <div class="box">
        <div class="box-label">Prepared For</div>
        <div><strong>${escapeHtml(q.customerName)}</strong></div>
        <div>${escapeHtml(q.customerPhone)}</div>
        <div>${escapeHtml(q.customerEmail)}</div>
      </div>
      <div class="box">
        <div class="box-label">Holiday Overview</div>
        <div><strong>${escapeHtml(q.packageTitle)}</strong></div>
        <div>${escapeHtml(q.destination)} (Ex-${escapeHtml(q.departureCity)})</div>
        <div class="mono">${escapeHtml(q.travelStartDate)} → ${escapeHtml(q.travelEndDate)} • ${escapeHtml(
          formatPax(q.adults, q.children),
        )} • ${escapeHtml(q.hotelPreference)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Package Component</th>
          <th class="text-right">Traveller Quote</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Accommodation, Meals, Sightseeing & Land Package</td>
          <td class="text-right mono">${escapeHtml(formatCurrency(q.baseAmount, currency))}</td>
        </tr>
        <tr>
          <td>Flights & Private Airport / Inter-City Transfers</td>
          <td class="text-right mono">${escapeHtml(formatCurrency(q.flightAndTransfers, currency))}</td>
        </tr>
        <tr>
          <td>Applicable GST & Tourism Taxes</td>
          <td class="text-right mono">${escapeHtml(formatCurrency(q.taxesAndFees, currency))}</td>
        </tr>
        ${
          q.discount > 0
            ? `<tr>
                <td style="color:#059669;">Promotional / Package Discount</td>
                <td class="text-right mono" style="color:#059669;">-${escapeHtml(
                  formatCurrency(q.discount, currency),
                )}</td>
              </tr>`
            : ""
        }
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-row totals-grand">
        <span>Total Package Price</span>
        <span class="mono">${escapeHtml(formatCurrency(q.totalAmount, currency))}</span>
      </div>
    </div>

    <div class="box" style="margin-top:18px;">
      <div class="box-label">Package Inclusions</div>
      <div>${escapeHtml(q.inclusionsNote)}</div>
      ${
        q.exclusionsNote
          ? `<div style="margin-top:8px;"><span class="box-label">Exclusions: </span>${escapeHtml(
              q.exclusionsNote,
            )}</div>`
          : ""
      }
    </div>

    ${itineraryHtml}

    <div class="terms">
      <strong>Terms & Booking Policy:</strong>\n${escapeHtml(
        terms ||
          "Rates are subject to availability at confirmation. 50% advance required to block rooms and vehicles.",
      )}
    </div>
  `;

  openPrintDocument(`ASL Quotation #${q.quoteNumber} — ${q.customerName}`, html, `ASL-Quotation-${q.quoteNumber}`);
}

export function exportVoucherPdf(params: {
  voucher: Voucher;
  company?: CompanyProfileConfig;
  terms?: string;
}) {
  const { voucher: v, company, terms } = params;
  const html = `
    ${renderBrandHeader(company, `${v.type} Confirmation Voucher`, `#${v.voucherNumber}`, `Booking Ref: #${v.bookingNumber}`)}
    <div class="grid-2">
      <div class="box">
        <div class="box-label">Guest / Lead Traveller</div>
        <div><strong>${escapeHtml(v.customerName)}</strong></div>
        <div class="mono">${escapeHtml(v.customerPhone)}</div>
        <div>Destination: ${escapeHtml(v.destination)}</div>
      </div>
      <div class="box">
        <div class="box-label">Supplier & Confirmation</div>
        <div><strong>${escapeHtml(v.supplierName)}</strong></div>
        <div>Confirmation #: <strong class="mono" style="color:#1d4ed8;">${escapeHtml(
          v.confirmationNumber,
        )}</strong></div>
        <div class="mono">${escapeHtml(v.serviceDate)} → ${escapeHtml(v.endDate)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Service Item</th>
          <th>Details & Specifications</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Service Title</strong></td>
          <td>${escapeHtml(v.title)}</td>
        </tr>
        <tr>
          <td><strong>Room / Vehicle / Slot</strong></td>
          <td>${escapeHtml(v.details)}</td>
        </tr>
        <tr>
          <td><strong>Meal Plan / Inclusions</strong></td>
          <td>${escapeHtml(v.inclusionsOrMealPlan)}</td>
        </tr>
        <tr>
          <td><strong>Check-in / Pickup Point</strong></td>
          <td>${escapeHtml(v.pickupOrCheckInInfo)}</td>
        </tr>
        <tr>
          <td><strong>24x7 Emergency Support</strong></td>
          <td class="mono">${escapeHtml(v.emergencyContact)}</td>
        </tr>
      </tbody>
    </table>

    <div class="box">
      <div class="box-label">Special Instructions</div>
      <div>${escapeHtml(v.specialInstructions || "Standard arrival assistance confirmed.")}</div>
    </div>

    <div class="terms">
      <strong>Voucher Instructions:</strong>\n${escapeHtml(
        terms || "Present this voucher along with valid photo ID at reception or pickup.",
      )}\nIssued by: ${escapeHtml(v.issuedBy)} on ${escapeHtml(v.issuedAt.slice(0, 10))}
    </div>
  `;

  openPrintDocument(`ASL Voucher #${v.voucherNumber} — ${v.customerName}`, html, `ASL-Voucher-${v.voucherNumber}`);
}

export function exportInvoicePdf(params: {
  invoice: Invoice;
  currency: string;
  company?: CompanyProfileConfig;
  terms?: string;
}) {
  const { invoice: inv, currency, company, terms } = params;
  const html = `
    ${renderBrandHeader(company, "Tax Invoice & Statement", `#${inv.invoiceNumber}`, `Issue Date: ${inv.issueDate} • Due: ${inv.dueDate}`)}
    <div class="grid-2">
      <div class="box">
        <div class="box-label">Billed To</div>
        <div><strong>${escapeHtml(inv.customerName)}</strong></div>
        <div>${escapeHtml(inv.billingCity)}</div>
        <div class="mono">${escapeHtml(inv.customerPhone)} • ${escapeHtml(inv.customerEmail)}</div>
        ${inv.customerGstin ? `<div class="mono">GSTIN: ${escapeHtml(inv.customerGstin)}</div>` : ""}
      </div>
      <div class="box">
        <div class="box-label">Payment Summary</div>
        <div>Booking Ref: <strong class="mono">#${escapeHtml(inv.bookingNumber)}</strong></div>
        <div>Status: <strong>${escapeHtml(inv.status)}</strong></div>
        <div>Bank: ${escapeHtml(company?.bankName || "HDFC Bank")} (A/C ${escapeHtml(
          company?.bankAccount || "50200048291034",
        )}, IFSC ${escapeHtml(company?.bankIfsc || "HDFC0000142")})</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="text-right">Qty</th>
          <th class="text-right">Rate</th>
          <th class="text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${inv.lineItems
          .map(
            (li) => `<tr>
              <td>${escapeHtml(li.description)}</td>
              <td class="text-right mono">${li.qty}</td>
              <td class="text-right mono">${escapeHtml(formatCurrency(li.rate, currency))}</td>
              <td class="text-right mono">${escapeHtml(formatCurrency(li.amount, currency))}</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-row">
        <span>Subtotal</span>
        <span class="mono">${escapeHtml(formatCurrency(inv.subtotal, currency))}</span>
      </div>
      <div class="totals-row">
        <span>GST (${inv.taxRate}%)</span>
        <span class="mono">${escapeHtml(formatCurrency(inv.taxAmount, currency))}</span>
      </div>
      ${
        inv.discount > 0
          ? `<div class="totals-row" style="color:#059669;">
              <span>Discount</span>
              <span class="mono">-${escapeHtml(formatCurrency(inv.discount, currency))}</span>
            </div>`
          : ""
      }
      <div class="totals-row totals-grand">
        <span>Invoice Total</span>
        <span class="mono">${escapeHtml(formatCurrency(inv.totalAmount, currency))}</span>
      </div>
      <div class="totals-row" style="color:#059669;">
        <span>Total Paid</span>
        <span class="mono">${escapeHtml(formatCurrency(inv.paidAmount, currency))}</span>
      </div>
      <div class="totals-row" style="font-weight:700;color:${inv.balanceDue > 0 ? "#d97706" : "#059669"};">
        <span>Balance Due</span>
        <span class="mono">${escapeHtml(formatCurrency(inv.balanceDue, currency))}</span>
      </div>
    </div>

    ${
      inv.receipts.length > 0
        ? `<div style="margin-top:20px;">
            <div class="box-label">Payment Receipts Recorded</div>
            <table>
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th class="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${inv.receipts
                  .map(
                    (r) => `<tr>
                      <td class="mono">${escapeHtml(r.receiptNumber)}</td>
                      <td class="mono">${escapeHtml(r.date)}</td>
                      <td>${escapeHtml(r.method)}</td>
                      <td class="mono">${escapeHtml(r.reference)}</td>
                      <td class="text-right mono">${escapeHtml(formatCurrency(r.amount, currency))}</td>
                    </tr>`,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>`
        : ""
    }

    <div class="terms">
      <strong>Invoice Terms:</strong>\n${escapeHtml(
        terms || "Payments payable to ASL Tours & Travels Pvt. Ltd.",
      )}
    </div>
  `;

  openPrintDocument(`ASL Invoice #${inv.invoiceNumber} — ${inv.customerName}`, html, `ASL-Invoice-${inv.invoiceNumber}`);
}

export function exportManagementReportPdf(params: {
  company?: CompanyProfileConfig;
  currency: string;
  periodLabel: string;
  kpis: Array<{ label: string; value: string }>;
  consultantRows: Array<{
    name: string;
    assigned: number;
    converted: number;
    rate: string;
    value: number;
  }>;
  invoiceRows: Array<{
    invoiceNumber: string;
    customerName: string;
    total: number;
    paid: number;
    balance: number;
    status: string;
  }>;
}) {
  const { company, currency, periodLabel, kpis, consultantRows, invoiceRows } = params;
  const html = `
    ${renderBrandHeader(company, "Management Analytics Report", "ASL-RPT", `Period: ${periodLabel} • Generated: ${new Date().toISOString().slice(0, 10)}`)}
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px;">
      ${kpis
        .map(
          (k) => `<div class="box">
            <div class="box-label">${escapeHtml(k.label)}</div>
            <div style="font-size:18px;font-weight:700;" class="mono">${escapeHtml(k.value)}</div>
          </div>`,
        )
        .join("")}
    </div>

    <div class="box-label">Consultant Conversion & Revenue</div>
    <table>
      <thead>
        <tr>
          <th>Consultant</th>
          <th class="text-right">Assigned</th>
          <th class="text-right">Booked</th>
          <th class="text-right">Conv. Rate</th>
          <th class="text-right">Value</th>
        </tr>
      </thead>
      <tbody>
        ${consultantRows
          .map(
            (r) => `<tr>
              <td>${escapeHtml(r.name)}</td>
              <td class="text-right mono">${r.assigned}</td>
              <td class="text-right mono">${r.converted}</td>
              <td class="text-right mono">${escapeHtml(r.rate)}%</td>
              <td class="text-right mono">${escapeHtml(formatCurrency(r.value, currency))}</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>

    <div class="box-label" style="margin-top:20px;">Billing & Outstanding Invoices Summary</div>
    <table>
      <thead>
        <tr>
          <th>Invoice #</th>
          <th>Customer</th>
          <th>Status</th>
          <th class="text-right">Total</th>
          <th class="text-right">Paid</th>
          <th class="text-right">Balance Due</th>
        </tr>
      </thead>
      <tbody>
        ${invoiceRows
          .map(
            (inv) => `<tr>
              <td class="mono">${escapeHtml(inv.invoiceNumber)}</td>
              <td>${escapeHtml(inv.customerName)}</td>
              <td>${escapeHtml(inv.status)}</td>
              <td class="text-right mono">${escapeHtml(formatCurrency(inv.total, currency))}</td>
              <td class="text-right mono">${escapeHtml(formatCurrency(inv.paid, currency))}</td>
              <td class="text-right mono">${escapeHtml(formatCurrency(inv.balance, currency))}</td>
            </tr>`,
          )
          .join("")}
      </tbody>
    </table>
  `;

  openPrintDocument(`ASL CRM Management Report (${periodLabel})`, html, `ASL-CRM-Report`);
}

export function exportRowsToCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
  filename: string,
) {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csvContent = [headers, ...rows].map((row) => row.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
