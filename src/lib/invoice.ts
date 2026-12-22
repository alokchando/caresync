/**
 * Client-side PDF invoice generator for paid appointments.
 *
 * `jspdf` is loaded dynamically so it is only fetched when a patient actually
 * downloads an invoice, keeping the initial page bundle small.
 */

import type { PublicPayment } from "@/lib/payments";

export type InvoiceFeeLine = {
  label: string;
  detail: string;
  /** Amount in minor units (cents), matching `PublicPayment.amount`. */
  amount: number;
};

export type InvoiceRegistrationSource = PublicPayment & {
  registrationNo?: string | null;
  registrationNumber?: string | null;
  patientRegistrationNo?: string | null;
  doctorRegistrationNo?: string | null;
  patient?: {
    registrationNo?: string | null;
    registrationNumber?: string | null;
  } | null;
  doctor?: {
    registrationNo?: string | null;
    registrationNumber?: string | null;
  } | null;
};

export function formatInvoiceMoney(
  amountCents: number,
  currency: string,
): string {
  const code = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(amountCents / 100);
  } catch {
    return `${(amountCents / 100).toFixed(2)} ${code}`;
  }
}

export function formatInvoiceDate(value: string | null | undefined): string {
  if (!value) return "—";

  // Calendar dates (`YYYY-MM-DD`) should not shift a day across time zones.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const parsed = dateOnly
    ? new Date(
        Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])),
      )
    : new Date(value);

  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(dateOnly ? { timeZone: "UTC" } : {}),
  }).format(parsed);
}

export function formatInvoiceDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function formatInvoiceTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function nonEmpty(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/**
 * Resolves the registration number shown on the invoice. Backends that expose
 * a patient/doctor registration number are preferred; otherwise the booking
 * reference is used as the appointment registration number.
 */
export function getInvoiceRegistrationNo(payment: PublicPayment): string {
  const source = payment as InvoiceRegistrationSource;
  return (
    nonEmpty(source.patientRegistrationNo) ??
    nonEmpty(source.registrationNo) ??
    nonEmpty(source.registrationNumber) ??
    nonEmpty(source.patient?.registrationNo) ??
    nonEmpty(source.patient?.registrationNumber) ??
    nonEmpty(payment.bookingRef) ??
    nonEmpty(payment.appointmentId) ??
    "—"
  );
}

/** Builds the line-item breakdown for a paid consultation. */
export function buildInvoiceFeeLines(payment: PublicPayment): InvoiceFeeLine[] {
  const total = Math.max(0, Math.round(payment.amount));
  const label = nonEmpty(payment.description) ?? "Consultation fee";

  return [
    {
      label,
      detail: `${payment.doctorName} · ${formatInvoiceDate(payment.date)}`,
      amount: total,
    },
    {
      label: "Platform & processing fee",
      detail: "Included",
      amount: 0,
    },
    {
      label: "Tax",
      detail: "Included",
      amount: 0,
    },
  ];
}

export function getInvoiceStatusLabel(status: PublicPayment["status"]): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function getInvoiceFileName(payment: PublicPayment): string {
  const reference =
    nonEmpty(payment.bookingRef) ?? nonEmpty(payment.txId) ?? payment.id;
  const safe = reference.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return `CareSync-Invoice-${safe || "appointment"}.pdf`;
}

function truncateToWidth(
  doc: import("jspdf").jsPDF,
  text: string,
  maxWidth: number,
): string {
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && doc.getTextWidth(`${result}…`) > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result.trimEnd()}…`;
}

/**
 * Generates a CareSync invoice PDF for an appointment payment and returns the
 * document. The UI only offers this for paid appointments, but the document
 * renders the payment's actual status badge so paid records always read PAID.
 */
export async function buildPaymentInvoicePdf(
  payment: PublicPayment,
): Promise<import("jspdf").jsPDF> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  const emerald: [number, number, number] = [5, 150, 105];
  const dark: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [100, 116, 139];
  const border: [number, number, number] = [226, 232, 240];
  const surface: [number, number, number] = [248, 250, 252];

  const money = (cents: number) => formatInvoiceMoney(cents, payment.currency);
  const registrationNo = getInvoiceRegistrationNo(payment);
  const feeLines = buildInvoiceFeeLines(payment);
  const total = Math.max(0, Math.round(payment.amount));
  const statusLabel = getInvoiceStatusLabel(payment.status);
  const isPaid = payment.status === "paid";

  // Accent band
  doc.setFillColor(...emerald);
  doc.rect(0, 0, pageWidth, 8, "F");

  // Brand header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...emerald);
  doc.text("CareSync", margin, 62);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text("CareSync Health Services", margin, 78);
  doc.text("Billing & Payment Receipt", margin, 91);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...dark);
  doc.text("INVOICE", pageWidth - margin, 62, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...muted);
  doc.text(
    `Invoice no. ${payment.bookingRef || payment.id}`,
    pageWidth - margin,
    78,
    { align: "right" },
  );
  doc.text(
    `Issued ${formatInvoiceDate(payment.paidAt ?? payment.createdAt)}`,
    pageWidth - margin,
    91,
    { align: "right" },
  );

  // Status badge (top right under metadata)
  const badgeText = statusLabel.toUpperCase();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  const badgeWidth = Math.max(64, doc.getTextWidth(badgeText) + 24);
  const badgeX = pageWidth - margin - badgeWidth;
  const badgeY = 104;
  if (isPaid) {
    doc.setFillColor(209, 250, 229);
    doc.setTextColor(4, 120, 87);
  } else {
    doc.setFillColor(...surface);
    doc.setTextColor(...muted);
  }
  doc.roundedRect(badgeX, badgeY, badgeWidth, 22, 11, 11, "F");
  doc.text(badgeText, badgeX + badgeWidth / 2, badgeY + 14.5, {
    align: "center",
  });

  doc.setDrawColor(...border);
  doc.setLineWidth(0.75);
  doc.line(margin, 132, pageWidth - margin, 132);

  // Patient / Appointment columns
  const colGap = 24;
  const colWidth = (contentWidth - colGap) / 2;
  const leftX = margin;
  const rightX = margin + colWidth + colGap;
  let leftY = 158;
  let rightY = 158;

  const sectionHeading = (text: string, x: number, y: number) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(text.toUpperCase(), x, y);
    return y + 15;
  };

  const detailRow = (
    label: string,
    value: string,
    x: number,
    y: number,
  ) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...muted);
    doc.text(label, x, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...dark);
    doc.text(truncateToWidth(doc, value, colWidth - 78), x + 78, y);
    return y + 16;
  };

  leftY = sectionHeading("Billed to", leftX, leftY);
  leftY = detailRow("Patient", payment.patientName, leftX, leftY);
  leftY = detailRow("Registration No.", registrationNo, leftX, leftY);
  leftY = detailRow("Patient ID", payment.patientId, leftX, leftY);

  rightY = sectionHeading("Appointment", rightX, rightY);
  rightY = detailRow("Doctor", payment.doctorName, rightX, rightY);
  rightY = detailRow("Clinic", payment.clinic, rightX, rightY);
  rightY = detailRow(
    "Schedule",
    `${formatInvoiceDate(payment.date)}, ${formatInvoiceTime(payment.startTime)} – ${formatInvoiceTime(payment.endTime)}`,
    rightX,
    rightY,
  );

  const firstCardBottom = Math.max(leftY, rightY) + 6;

  // Payment details card
  doc.setFillColor(...surface);
  doc.roundedRect(margin, firstCardBottom, contentWidth, 68, 8, 8, "F");

  const metaCols = [
    {
      label: "Transaction ID (txId)",
      value: payment.txId ?? "—",
    },
    {
      label: "Booking reference",
      value: payment.bookingRef || "—",
    },
    {
      label: "Paid on",
      value: payment.paidAt ? formatInvoiceDateTime(payment.paidAt) : "—",
    },
    {
      label: "Payment status",
      value: statusLabel,
    },
  ];

  const metaColWidth = (contentWidth - 36) / 4;
  metaCols.forEach((meta, index) => {
    const x = margin + 18 + index * metaColWidth;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(meta.label.toUpperCase(), x, firstCardBottom + 26);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...(meta.label === "Payment status" && isPaid ? emerald : dark));
    doc.text(
      truncateToWidth(doc, meta.value, metaColWidth - 12),
      x,
      firstCardBottom + 42,
    );
  });

  // Fee breakdown table
  const tableTop = firstCardBottom + 100;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...dark);
  doc.text("Fee breakdown", margin, tableTop);

  const tableHeaderY = tableTop + 16;
  doc.setFillColor(...surface);
  doc.roundedRect(margin, tableHeaderY, contentWidth, 26, 5, 5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text("DESCRIPTION", margin + 14, tableHeaderY + 17);
  doc.text(
    "AMOUNT",
    pageWidth - margin - 14,
    tableHeaderY + 17,
    { align: "right" },
  );

  let rowY = tableHeaderY + 46;
  for (const line of feeLines) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...dark);
    doc.text(truncateToWidth(doc, line.label, contentWidth - 150), margin + 14, rowY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...muted);
    doc.text(truncateToWidth(doc, line.detail, contentWidth - 150), margin + 14, rowY + 14);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...(line.amount === 0 ? muted : dark));
    doc.text(money(line.amount), pageWidth - margin - 14, rowY, {
      align: "right",
    });

    rowY += 34;
    doc.setDrawColor(...border);
    doc.setLineWidth(0.5);
    doc.line(margin + 14, rowY - 12, pageWidth - margin - 14, rowY - 12);
  }

  // Total row
  const totalY = rowY + 6;
  doc.setFillColor(...emerald);
  doc.roundedRect(margin, totalY, contentWidth, 38, 8, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text("TOTAL PAID", margin + 16, totalY + 23.5);

  doc.setFontSize(13);
  doc.text(money(total), pageWidth - margin - 16, totalY + 24, {
    align: "right",
  });

  // Patient/doctor note
  const noteY = totalY + 70;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...dark);
  doc.text("Payment record", margin, noteY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  const noteLines = [
    `Patient: ${payment.patientName}  ·  Doctor: ${payment.doctorName}  ·  Clinic: ${payment.clinic}`,
    `Transaction ID: ${payment.txId ?? "Not provided"}  ·  Status: ${statusLabel}`,
    "This invoice was generated for a completed CareSync appointment payment.",
    "Please keep it for your records. For billing questions, contact the clinic.",
  ];
  noteLines.forEach((line, index) => {
    doc.text(truncateToWidth(doc, line, contentWidth), margin, noteY + 16 + index * 14);
  });

  // Footer
  doc.setDrawColor(...border);
  doc.setLineWidth(0.75);
  doc.line(margin, pageHeight - 56, pageWidth - margin, pageHeight - 56);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text(
    "CareSync · Secure appointment payments · Generated invoice",
    margin,
    pageHeight - 38,
  );
  doc.text(
    payment.bookingRef || payment.id,
    pageWidth - margin,
    pageHeight - 38,
    { align: "right" },
  );

  return doc;
}

/** Generates and downloads the invoice PDF for a paid appointment. */
export async function downloadPaymentInvoice(
  payment: PublicPayment,
): Promise<string> {
  const doc = await buildPaymentInvoicePdf(payment);
  const fileName = getInvoiceFileName(payment);
  doc.save(fileName);
  return fileName;
}
