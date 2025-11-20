import { NextRequest, NextResponse } from "next/server";

import { getCurrentOrganizerId } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { getEventById } from "@/lib/repositories/eventsRepo";
import { listOrdersByEvent } from "@/lib/repositories/ordersRepo";

async function loadEventIfAuthorized(eventId: string, organizerId: string) {
  const event = await getEventById(eventId);

  if (!event || event.organizer_id !== organizerId) {
    return null;
  }

  return event;
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  // TODO: Replace mock organizer resolution with authenticated organizer context.
  const organizerId = getCurrentOrganizerId(request);
  const eventId = params.id;

  try {
    const event = await loadEventIfAuthorized(eventId, organizerId);

    if (!event) {
      return jsonError("Event not found", 404);
    }

    const orders = await listOrdersByEvent(event.id);
    return NextResponse.json({ orders });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to fetch orders", 500);
  }
}
