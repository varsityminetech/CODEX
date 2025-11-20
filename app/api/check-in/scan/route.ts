import { NextRequest, NextResponse } from "next/server";

import { supabaseAdminClient } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { getTicketByQrCode } from "@/lib/repositories/ticketsRepo";
import type { Event, TicketWithRelations } from "@/types/db";

export const runtime = "nodejs";

// TODO: Add authenticated operator context and event scoping for check-in actions.

function isEventActive(event: Event): boolean {
  try {
    const now = new Date();
    const startsAt = new Date(event.starts_at);
    const endsAt = event.ends_at ? new Date(event.ends_at) : null;

    return startsAt <= now && (!endsAt || now <= endsAt);
  } catch {
    return false;
  }
}

function buildTicketSummary(ticket: TicketWithRelations, checkedInAt?: string) {
  return {
    id: ticket.id,
    attendee_name: ticket.attendee_name ?? null,
    attendee_email: ticket.attendee_email ?? null,
    event_id: ticket.event?.id ?? null,
    event_title: ticket.event?.title ?? null,
    checked_in_at: checkedInAt ?? ticket.checked_in_at ?? null,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const qrPayload =
      typeof body?.qr_payload === "string" ? body.qr_payload.trim() : "";

    if (!qrPayload) {
      return jsonError("qr_payload is required", 400);
    }

    const ticket = await getTicketByQrCode(qrPayload);

    if (!ticket || !ticket.event) {
      return NextResponse.json({ status: "invalid" });
    }

    if (!isEventActive(ticket.event)) {
      return NextResponse.json({ status: "invalid", reason: "inactive_event" });
    }

    if (ticket.status === "checked_in" || ticket.checked_in_at) {
      return NextResponse.json({
        status: "already_used",
        ticket: buildTicketSummary(ticket),
      });
    }

    if (ticket.status === "cancelled") {
      return NextResponse.json({ status: "invalid", reason: "cancelled" });
    }

    const nowIso = new Date().toISOString();

    const { data: updatedTicket, error: updateError } =
      await supabaseAdminClient
        .from("tickets")
        .update({
          status: "checked_in",
          checked_in_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", ticket.id)
        .eq("status", "issued")
        .select("*")
        .maybeSingle();

    if (updateError) {
      return jsonError(updateError.message ?? "Failed to update ticket", 400);
    }

    if (!updatedTicket) {
      return NextResponse.json({
        status: "already_used",
        ticket: buildTicketSummary(ticket),
      });
    }

    const { error: logError } = await supabaseAdminClient
      .from("check_in_logs")
      .insert({
        ticket_id: ticket.id,
        scanned_at: nowIso,
      });

    if (logError) {
      return jsonError(logError.message ?? "Failed to record check-in", 400);
    }

    return NextResponse.json({
      status: "valid",
      ticket: buildTicketSummary(ticket, nowIso),
    });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to validate ticket", 400);
  }
}
