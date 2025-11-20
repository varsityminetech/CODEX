export type UUID = string;

export type TicketStatus = "issued" | "cancelled" | "checked_in";

export interface Organizer {
  id: UUID;
  name: string;
  slug: string;
  contact_email?: string | null;
  contact_phone?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: UUID;
  organizer_id: UUID;
  title: string;
  slug: string;
  description?: string | null;
  venue?: string | null;
  starts_at: string;
  ends_at?: string | null;
  timezone?: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface TicketType {
  id: UUID;
  event_id: UUID;
  name: string;
  description?: string | null;
  price: number;
  currency: string;
  quantity_available?: number | null;
  sales_start?: string | null;
  sales_end?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: UUID;
  organizer_id: UUID;
  buyer_name?: string | null;
  buyer_email?: string | null;
  buyer_phone?: string | null;
  gst_number?: string | null;
  base_amount: number;
  gst_rate?: number | null;
  gst_amount: number;
  total_amount: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: UUID;
  order_id: UUID;
  ticket_type_id: UUID;
  quantity: number;
  base_amount: number;
  gst_rate?: number | null;
  gst_amount: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: UUID;
  order_item_id: UUID;
  ticket_type_id: UUID;
  event_id: UUID;
  status: TicketStatus;
  attendee_name?: string | null;
  attendee_email?: string | null;
  issued_at: string;
  cancelled_at?: string | null;
  checked_in_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CheckInLog {
  id: UUID;
  ticket_id: UUID;
  scanned_by?: string | null;
  scanned_at: string;
  location?: string | null;
  notes?: string | null;
}

export type NewOrganizer = Omit<Organizer, "id" | "created_at" | "updated_at">;
export type NewEvent = Omit<Event, "id" | "created_at" | "updated_at">;
export type NewTicketType = Omit<TicketType, "id" | "created_at" | "updated_at">;
export type NewOrder = Omit<Order, "id" | "created_at" | "updated_at">;
export type NewOrderItem = Omit<OrderItem, "id" | "created_at" | "updated_at">;
export type NewTicket = Omit<Ticket, "id" | "created_at" | "updated_at">;
export type NewCheckInLog = Omit<CheckInLog, "id">;

export type OrderWithItems = Order & { order_items: OrderItem[] };
export type TicketWithRelations = Ticket & {
  order_item?: OrderItem;
  ticket_type?: TicketType;
  event?: Event;
};

export type EventStats = {
  totalTicketsSold: number;
  totalRevenue: number;
  totalGst: number;
};
