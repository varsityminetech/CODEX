import PDFDocument from "pdfkit";
import QRCode from "qrcode";

import { getOrderById } from "@/lib/repositories/ordersRepo";
import { getTicketById } from "@/lib/repositories/ticketsRepo";
import type { TicketWithRelations } from "@/types/db";

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatDateTime(isoString: string | null | undefined, timezone?: string | null) {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    return date.toLocaleString("en-US", {
      timeZone: timezone ?? "UTC",
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return isoString;
  }
}

async function buildQrCode(payload: string): Promise<Buffer> {
  const dataUrl = await QRCode.toDataURL(payload, { margin: 1, scale: 4 });
  const base64 = dataUrl.split(",")[1];
  return Buffer.from(base64, "base64");
}

async function renderPdf(
  ticket: TicketWithRelations,
  currency: string,
  buyerName?: string | null,
  buyerEmail?: string | null
): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks: Buffer[] = [];

  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk as Buffer));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const event = ticket.event!;
  const ticketType = ticket.ticket_type!;
  const orderItem = ticket.order_item!;

  const qrPayload = ticket.id;
  const qrImage = await buildQrCode(qrPayload);

  doc.fontSize(22).text(event.title, { align: "left" });
  doc.moveDown(0.3);
  doc.fontSize(12).fillColor("#555").text(event.venue ?? "", { continued: false });
  doc.text(
    `${formatDateTime(event.starts_at, event.timezone)}${
      event.ends_at ? ` - ${formatDateTime(event.ends_at, event.timezone)}` : ""
    }`
  );
  doc.moveDown(1);

  doc.fillColor("#000").fontSize(16).text("Ticket", { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12);
  doc.text(`Ticket ID: ${ticket.id}`);
  doc.text(`Ticket Type: ${ticketType.name}`);
  doc.text(`Status: ${ticket.status}`);
  doc.text(`Attendee: ${ticket.attendee_name ?? buyerName ?? "Not provided"}`);
  doc.text(`Email: ${ticket.attendee_email ?? buyerEmail ?? "Not provided"}`);
  doc.moveDown(1);

  doc.fontSize(16).text("Pricing", { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12);
  doc.text(`Unit Price: ${formatCurrency(Number(ticketType.price ?? 0), currency)}`);
  doc.text(`Quantity: ${orderItem.quantity}`);
  doc.text(`Base Amount: ${formatCurrency(orderItem.base_amount, currency)}`);
  doc.text(`GST Rate: ${orderItem.gst_rate != null ? `${orderItem.gst_rate}%` : "N/A"}`);
  doc.text(`GST Amount: ${formatCurrency(orderItem.gst_amount, currency)}`);
  doc.text(`Total Amount: ${formatCurrency(orderItem.total_amount, currency)}`);
  doc.moveDown(1);

  doc.fontSize(12).text("Scan to validate", { align: "left" });
  doc.moveDown(0.3);
  doc.image(qrImage, { fit: [140, 140] });

  doc.end();
  return finished;
}

export async function generateTicketPdfBuffer(ticketId: string): Promise<Buffer> {
  const ticket = await getTicketById(ticketId);
  if (!ticket || !ticket.event || !ticket.ticket_type || !ticket.order_item) {
    throw new Error("Ticket not found or missing related data");
  }

  const order = await getOrderById(ticket.order_item.order_id);
  if (!order) {
    throw new Error("Order not found for ticket");
  }

  return renderPdf(
    ticket,
    ticket.ticket_type.currency ?? "INR",
    order.buyer_name,
    order.buyer_email
  );
}
