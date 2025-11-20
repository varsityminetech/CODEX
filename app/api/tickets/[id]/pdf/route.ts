import { NextRequest, NextResponse } from "next/server";

import { jsonError } from "@/lib/http";
import { generateTicketPdfBuffer } from "@/lib/tickets/pdfGenerator";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const pdfBuffer = await generateTicketPdfBuffer(params.id);

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="ticket-${params.id}.pdf"`,
      },
    });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to generate ticket PDF", 400);
  }
}
