import { NextRequest, NextResponse } from "next/server";
import type { RazorpayOrder } from "razorpay/dist/types/orders";

import { supabaseAdminClient } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { razorpayClient } from "@/lib/payments/razorpay";
import { createOrder, createOrderItem } from "@/lib/repositories/ordersRepo";
import { getEventById } from "@/lib/repositories/eventsRepo";
import { getTicketTypeById } from "@/lib/repositories/ticketTypesRepo";
import type { TicketType } from "@/types/db";

type CheckoutRequest = {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  buyer_name?: string;
  buyer_email?: string;
  buyer_phone?: string;
  gst_number?: string;
  gst_rate?: number;
};

type ValidatedCheckout = {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  gstNumber: string | null;
  gstRate: number | null;
};

export async function POST(request: NextRequest) {
  // TODO: Add bot protection and authenticated user association when available.
  const body = await request.json().catch(() => null);
  const { data, errors } = validateRequest(body as CheckoutRequest);

  if (!data) {
    return jsonError("Invalid checkout payload", 400, errors);
  }

  try {
    const event = await getEventById(data.eventId);
    if (!event || !event.is_published) {
      return jsonError("Event not available", 404);
    }

    const ticketType = await getTicketTypeById(data.ticketTypeId);
    if (!ticketType || ticketType.event_id !== event.id) {
      return jsonError("Ticket type not available for this event", 404);
    }

    const availabilityError = await validateAvailability(ticketType, data.quantity);
    if (availabilityError) {
      return jsonError(availabilityError, 400);
    }

    const timingError = validateSalesWindow(ticketType);
    if (timingError) {
      return jsonError(timingError, 400);
    }

    const { baseAmount, gstAmount, totalAmount, currency } =
      calculateAmounts(ticketType, data.quantity, data.gstRate);

    const order = await createOrder({
      organizer_id: event.organizer_id,
      buyer_name: data.buyerName,
      buyer_email: data.buyerEmail,
      buyer_phone: data.buyerPhone,
      gst_number: data.gstNumber,
      base_amount: baseAmount,
      gst_rate: data.gstRate,
      gst_amount: gstAmount,
      total_amount: totalAmount,
      status: "pending",
    });

    await createOrderItem({
      order_id: order.id,
      ticket_type_id: ticketType.id,
      quantity: data.quantity,
      base_amount: baseAmount,
      gst_rate: data.gstRate,
      gst_amount: gstAmount,
      total_amount: totalAmount,
    });

    const razorpayOrder = await createRazorpayOrder({
      amount: totalAmount,
      currency,
      receipt: order.id,
      eventId: event.id,
      ticketTypeId: ticketType.id,
      buyerEmail: order.buyer_email,
    });

    return NextResponse.json({
      orderId: order.id,
      razorpayOrderId: razorpayOrder.id,
      amount: totalAmount,
      currency,
    });
  } catch (error) {
    return jsonError((error as Error).message ?? "Failed to create checkout order", 500);
  }
}

function validateRequest(body: CheckoutRequest | null): {
  data: ValidatedCheckout | null;
  errors: string[];
} {
  const errors: string[] = [];

  const eventId = typeof body?.eventId === "string" ? body.eventId.trim() : "";
  const ticketTypeId =
    typeof body?.ticketTypeId === "string" ? body.ticketTypeId.trim() : "";
  const quantity = Number.isInteger(body?.quantity) ? Number(body?.quantity) : 0;

  if (!eventId) errors.push("eventId is required");
  if (!ticketTypeId) errors.push("ticketTypeId is required");
  if (quantity <= 0) errors.push("quantity must be a positive integer");

  const buyerName = typeof body?.buyer_name === "string" ? body.buyer_name.trim() : "";
  const buyerEmail = typeof body?.buyer_email === "string" ? body.buyer_email.trim() : "";
  const buyerPhone = typeof body?.buyer_phone === "string" ? body.buyer_phone.trim() : "";
  const gstNumber = typeof body?.gst_number === "string" ? body.gst_number.trim() : null;

  if (!buyerName) errors.push("buyer_name is required");
  if (!buyerEmail) errors.push("buyer_email is required");
  if (!buyerPhone) errors.push("buyer_phone is required");

  if (buyerEmail && !buyerEmail.includes("@")) errors.push("buyer_email must be valid");
  if (buyerPhone && buyerPhone.replace(/\D/g, "").length < 6) errors.push("buyer_phone must be valid");

  let gstRate: number | null = null;
  if (body?.gst_rate !== undefined) {
    if (
      typeof body.gst_rate !== "number" ||
      Number.isNaN(body.gst_rate) ||
      body.gst_rate < 0 ||
      body.gst_rate > 100
    ) {
      errors.push("gst_rate must be between 0 and 100 when provided");
    } else {
      gstRate = body.gst_rate;
    }
  }

  return {
    data:
      errors.length > 0
        ? null
        : {
            eventId,
            ticketTypeId,
            quantity,
            buyerName,
            buyerEmail,
            buyerPhone,
            gstNumber,
            gstRate,
          },
    errors,
  };
}

async function validateAvailability(
  ticketType: TicketType,
  requestedQuantity: number
): Promise<string | null> {
  if (ticketType.quantity_available == null) {
    return null;
  }

  const { count, error } = await supabaseAdminClient
    .from("tickets")
    .select("id", { count: "exact", head: true })
    .eq("ticket_type_id", ticketType.id)
    .neq("status", "cancelled");

  if (error) {
    throw new Error(`Failed to check ticket availability: ${error.message}`);
  }

  const sold = count ?? 0;
  const remaining = ticketType.quantity_available - sold;

  if (requestedQuantity > remaining) {
    return "Not enough tickets available";
  }

  return null;
}

function validateSalesWindow(ticketType: TicketType): string | null {
  const now = Date.now();

  if (ticketType.sales_start) {
    const start = Date.parse(ticketType.sales_start);
    if (!Number.isNaN(start) && now < start) {
      return "Ticket sales have not started yet";
    }
  }

  if (ticketType.sales_end) {
    const end = Date.parse(ticketType.sales_end);
    if (!Number.isNaN(end) && now > end) {
      return "Ticket sales have ended";
    }
  }

  return null;
}

function toNumber(value: number | string): number {
  const parsed = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(parsed)) {
    throw new Error("Invalid numeric value for ticket price");
  }
  return parsed;
}

function calculateAmounts(ticketType: TicketType, quantity: number, gstRate: number | null) {
  const price = toNumber(ticketType.price);
  if (price < 0) {
    throw new Error("Ticket price cannot be negative");
  }

  const basePaise = Math.round(price * 100) * quantity;
  const rate = gstRate ?? 0;
  const gstPaise = Math.round((basePaise * rate) / 100);
  const totalPaise = basePaise + gstPaise;

  return {
    baseAmount: Number((basePaise / 100).toFixed(2)),
    gstAmount: Number((gstPaise / 100).toFixed(2)),
    totalAmount: Number((totalPaise / 100).toFixed(2)),
    currency: ticketType.currency ?? "INR",
  };
}

type CreateRazorpayOrderParams = {
  amount: number;
  currency: string;
  receipt: string;
  eventId: string;
  ticketTypeId: string;
  buyerEmail: string | null;
};

async function createRazorpayOrder(params: CreateRazorpayOrderParams): Promise<RazorpayOrder> {
  return razorpayClient.orders.create({
    amount: Math.round(params.amount * 100),
    currency: params.currency,
    receipt: params.receipt,
    notes: {
      order_id: params.receipt,
      event_id: params.eventId,
      ticket_type_id: params.ticketTypeId,
      buyer_email: params.buyerEmail ?? "",
    },
  });
}
