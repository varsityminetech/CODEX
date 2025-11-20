import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Event, EventStats, OrderWithItems, TicketType } from "@/types/db";

type EventResponse = { event?: Event; error?: string };
type TicketTypesResponse = { ticketTypes?: TicketType[]; error?: string };
type OrdersResponse = { orders?: OrderWithItems[]; error?: string };
type StatsResponse = { stats?: EventStats; error?: string };

async function fetchJson<T>(url: string, organizerId: string): Promise<T | null> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { "x-organizer-id": organizerId },
  });

  if (!response.ok) {
    console.error(`Failed to fetch ${url}`, await response.text());
    return null;
  }

  return (await response.json()) as T;
}

function formatDate(dateString?: string | null) {
  if (!dateString) return "TBD";
  const date = new Date(dateString);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatCurrency(amount: number | undefined | null, currency: string = "INR") {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount ?? 0);
}

function computeSales(ticketTypes: TicketType[], orders: OrderWithItems[]) {
  const soldByType = new Map<string, number>();

  for (const order of orders) {
    for (const item of order.order_items ?? []) {
      soldByType.set(item.ticket_type_id, (soldByType.get(item.ticket_type_id) ?? 0) + item.quantity);
    }
  }

  return ticketTypes.map((ticketType) => ({
    ...ticketType,
    sold: soldByType.get(ticketType.id) ?? 0,
  }));
}

export default async function EventDetailsPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { organizerId?: string };
}) {
  const organizerId = searchParams?.organizerId || "mock-organizer-id";
  const eventUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/organizers/events/${params.id}`;
  const ticketTypesUrl = `${eventUrl}/ticket-types`;
  const ordersUrl = `${eventUrl}/orders`;
  const statsUrl = `${eventUrl}/stats`;

  const [eventRes, ticketTypesRes, ordersRes, statsRes] = await Promise.all([
    fetchJson<EventResponse>(eventUrl, organizerId),
    fetchJson<TicketTypesResponse>(ticketTypesUrl, organizerId),
    fetchJson<OrdersResponse>(ordersUrl, organizerId),
    fetchJson<StatsResponse>(statsUrl, organizerId),
  ]);

  const event = eventRes?.event;
  const ticketTypes = ticketTypesRes?.ticketTypes ?? [];
  const orders = ordersRes?.orders ?? [];
  const ticketTypesWithSales = computeSales(ticketTypes, orders);
  const fallbackRevenue = orders.reduce((sum, order) => sum + (order.total_amount ?? 0), 0);
  const fallbackGst = orders.reduce((sum, order) => sum + (order.gst_amount ?? 0), 0);
  const fallbackSold = ticketTypesWithSales.reduce((sum, ticket) => sum + ticket.sold, 0);
  const totalRevenue = statsRes?.stats?.totalRevenue ?? fallbackRevenue;
  const totalSold = statsRes?.stats?.totalTicketsSold ?? fallbackSold;
  const totalGst = statsRes?.stats?.totalGst ?? fallbackGst;

  if (!event) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Event not found</CardTitle>
          <CardDescription>Please check the URL and try again.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/organizer">Back to events</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const displayCurrency = ticketTypesWithSales[0]?.currency ?? "INR";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
          <p className="text-muted-foreground">{formatDate(event.starts_at)}</p>
        </div>
        <Badge variant={event.is_published ? "default" : "outline"}>
          {event.is_published ? "Published" : "Draft"}
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Total Tickets Sold</CardTitle>
            <CardDescription>Across all ticket types</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{totalSold}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Revenue</CardTitle>
            <CardDescription>Gross collected (from orders)</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{formatCurrency(totalRevenue, displayCurrency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>GST Collected</CardTitle>
            <CardDescription>Total GST across orders</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{formatCurrency(totalGst, displayCurrency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
            <CardDescription>Publish state</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-medium">{event.is_published ? "Published" : "Draft"}</p>
            {event.venue ? (
              <p className="text-sm text-muted-foreground">Venue: {event.venue}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ticket Types</CardTitle>
          <CardDescription>Inventory and sales per ticket type.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Sold</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ticketTypesWithSales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No ticket types yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  ticketTypesWithSales.map((ticketType) => (
                    <TableRow key={ticketType.id}>
                      <TableCell className="font-medium">{ticketType.name}</TableCell>
                      <TableCell>{formatCurrency(ticketType.price, ticketType.currency)}</TableCell>
                      <TableCell>
                        {ticketType.quantity_available ?? "Unlimited"}
                      </TableCell>
                      <TableCell>{ticketType.sold}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>Latest purchases for this event.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/organizer">Back to events</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Buyer</TableHead>
                  <TableHead>Tickets</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No orders yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  orders
                    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
                    .slice(0, 5)
                    .map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.buyer_name ?? "Guest"}</TableCell>
                        <TableCell>
                          {order.order_items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0}
                        </TableCell>
                        <TableCell>{formatCurrency(order.total_amount, displayCurrency)}</TableCell>
                        <TableCell>{formatDate(order.created_at)}</TableCell>
                      </TableRow>
                    ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
