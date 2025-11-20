import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Event } from "@/types/db";

type EventsResponse = { events?: Event[]; error?: string };

async function fetchOrganizerEvents(organizerId: string): Promise<Event[]> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/organizers/events`, {
    cache: "no-store",
    headers: { "x-organizer-id": organizerId },
  });

  if (!response.ok) {
    console.error("Failed to load events", await response.text());
    return [];
  }

  const data = (await response.json()) as EventsResponse;
  return data.events ?? [];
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

export default async function OrganizerDashboard({
  searchParams,
}: {
  searchParams?: { organizerId?: string };
}) {
  const organizerId = searchParams?.organizerId || "mock-organizer-id";
  const events = await fetchOrganizerEvents(organizerId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Organizer Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your events, ticket types, and orders.
          </p>
        </div>
        <Button asChild>
          <Link href="/api/organizers/events" prefetch={false}>
            Create Event (API)
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Events</CardTitle>
          <CardDescription>Your events and quick stats.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Tickets Sold</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      No events yet. Create your first event to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell className="font-medium">{event.title}</TableCell>
                      <TableCell>{formatDate(event.starts_at)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">—</TableCell>
                      <TableCell className="text-right text-muted-foreground">—</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={event.is_published ? "default" : "outline"}>
                          {event.is_published ? "Published" : "Draft"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/organizer/events/${event.id}`}>View</Link>
                        </Button>
                      </TableCell>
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
