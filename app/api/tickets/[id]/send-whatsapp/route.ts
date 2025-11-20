import { NextRequest, NextResponse } from "next/server";

import { jsonError } from "@/lib/http";
import { generateTicketPdfBuffer } from "@/lib/tickets/pdfGenerator";
import { sendTicketViaWhatsApp } from "@/lib/whatsapp";

export const runtime = "nodejs";

// TODO: Authorize ticket access before sending via WhatsApp.

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";

    if (!phone) {
      return jsonError("phone is required", 400);
    }

    const pdfBuffer = await generateTicketPdfBuffer(params.id);

    const result = await sendTicketViaWhatsApp({
      phone,
      ticketId: params.id,
      pdfBuffer,
    });

    return NextResponse.json({ success: result.success });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to send ticket", 400);
  }
}
