import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function HomePage() {
  return (
    <div className="grid gap-8">
      <div className="flex flex-col gap-3">
        <Badge variant="secondary" className="w-fit">UI Preview</Badge>
        <h1 className="text-3xl font-bold tracking-tight">
          Kooj Ticketing – Minimal Event Ticketing
        </h1>
        <p className="text-muted-foreground">
          A lightweight starting point for the Kooj Ticketing platform. More features and design polish will follow soon.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Example form</CardTitle>
          <CardDescription>Quick sample of form controls using the design system.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="Add a placeholder" />
          </div>
          <div className="flex gap-3">
            <Button type="button">Primary action</Button>
            <Button type="button" variant="secondary">
              Secondary
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
