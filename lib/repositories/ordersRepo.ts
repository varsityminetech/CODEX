import { supabaseAdminClient } from "../db";
import {
  NewOrder,
  NewOrderItem,
  Order,
  OrderItem,
  OrderWithItems,
  UUID,
  EventStats,
} from "../../types/db";

export async function createOrder(order: NewOrder): Promise<Order> {
  const { data, error } = await supabaseAdminClient
    .from<Order>("orders")
    .insert(order)
    .select()
    .single();

  if (error || !data) {
    throw new Error(`Failed to create order: ${error?.message ?? "unknown error"}`);
  }

  return data;
}

export async function createOrderItem(item: NewOrderItem): Promise<OrderItem> {
  const { data, error } = await supabaseAdminClient
    .from<OrderItem>("order_items")
    .insert(item)
    .select()
    .single();

  if (error || !data) {
    throw new Error(
      `Failed to create order item: ${error?.message ?? "unknown error"}`
    );
  }

  return data;
}

export async function getOrderById(id: UUID): Promise<OrderWithItems | null> {
  const { data, error } = await supabaseAdminClient
    .from<OrderWithItems>("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch order: ${error.message}`);
  }

  return data;
}

type OrderWithEventFilter = Order & {
  order_items: (OrderItem & { ticket_types?: Record<string, unknown> })[];
};

export async function listOrdersByEvent(eventId: UUID): Promise<OrderWithItems[]> {
  const { data, error } = await supabaseAdminClient
    .from<OrderWithEventFilter>("orders")
    .select("*, order_items!inner(*, ticket_types!inner(event_id))")
    .eq("order_items.ticket_types.event_id", eventId);

  if (error) {
    throw new Error(`Failed to list orders: ${error.message}`);
  }

  const normalizedOrders: OrderWithItems[] = (data ?? []).map((order) => ({
    ...order,
    order_items:
      order.order_items?.map(({ ticket_types: _ticketTypes, ...item }) => item) ?? [],
  }));

  return normalizedOrders;
}

type OrderItemWithEvent = OrderItem & {
  ticket_types?: { event_id: UUID };
};

export async function getEventStats(eventId: UUID): Promise<EventStats> {
  const { data, error } = await supabaseAdminClient
    .from<OrderItemWithEvent>("order_items")
    .select("quantity,total_amount,gst_amount,ticket_types!inner(event_id)")
    .eq("ticket_types.event_id", eventId);

  if (error) {
    throw new Error(`Failed to load event stats: ${error.message}`);
  }

  const totals = (data ?? []).reduce(
    (acc, item) => {
      return {
        totalTicketsSold: acc.totalTicketsSold + (item.quantity ?? 0),
        totalRevenue: acc.totalRevenue + (item.total_amount ?? 0),
        totalGst: acc.totalGst + (item.gst_amount ?? 0),
      };
    },
    { totalTicketsSold: 0, totalRevenue: 0, totalGst: 0 }
  );

  return totals;
}
