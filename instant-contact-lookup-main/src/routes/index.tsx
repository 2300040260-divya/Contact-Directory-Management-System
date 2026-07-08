import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import {
  Phone,
  Search,
  UserPlus,
  Pencil,
  Trash2,
  Users,
  PhoneCall,
} from "lucide-react";
import { Directory, type Contact, normalizeNumber } from "@/lib/directory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Contact Directory — Instant Phone & Name Lookup" },
      {
        name: "description",
        content:
          "Instant contact-centre phone directory: look up contacts by number, reverse-lookup numbers by name, and manage multiple numbers per contact.",
      },
      { property: "og:title", content: "Contact Directory — Instant Lookup" },
      {
        property: "og:description",
        content:
          "Look up contacts by phone number or reverse-lookup by name with instant results.",
      },
    ],
  }),
  component: Index,
});

function seed(dir: Directory) {
  dir.add("Mahendra", "+91 98765 43210");
  dir.add("Mahendra", "9988776655");
  dir.add("Rahul", "9123456789");
}

function Index() {
  const dirRef = useRef<Directory | null>(null);
  if (dirRef.current === null) {
    dirRef.current = new Directory();
    seed(dirRef.current);
  }
  const dir = dirRef.current;
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);
  const contacts = useMemo(() => dir.all(), [dir, version]);
  const totalNumbers = useMemo(
    () => contacts.reduce((sum, c) => sum + c.numbers.length, 0),
    [contacts],
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-5">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <PhoneCall className="size-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Contact Directory
            </h1>
            <p className="text-sm text-muted-foreground">
              Instant phone lookup &amp; reverse name lookup for agents
            </p>
          </div>
          <div className="ml-auto flex gap-6 text-right">
            <Stat label="Contacts" value={contacts.length} />
            <Stat label="Numbers" value={totalNumbers} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-6 py-8 lg:grid-cols-[1fr_1.1fr]">
        <ActionsPanel dir={dir} onChange={refresh} />
        <ContactsPanel contacts={contacts} />
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
    </div>
  );
}

function ActionsPanel({
  dir,
  onChange,
}: {
  dir: Directory;
  onChange: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agent Actions</CardTitle>
        <CardDescription>
          Search, add, or manage contacts. Numbers are normalised automatically.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="lookup">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="lookup">
              <Search className="mr-1.5 size-4" /> Lookup
            </TabsTrigger>
            <TabsTrigger value="add">
              <UserPlus className="mr-1.5 size-4" /> Add
            </TabsTrigger>
            <TabsTrigger value="manage">
              <Pencil className="mr-1.5 size-4" /> Manage
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lookup" className="mt-4">
            <LookupForms dir={dir} />
          </TabsContent>
          <TabsContent value="add" className="mt-4">
            <AddForm dir={dir} onChange={onChange} />
          </TabsContent>
          <TabsContent value="manage" className="mt-4 space-y-6">
            <UpdateForm dir={dir} onChange={onChange} />
            <DeleteForm dir={dir} onChange={onChange} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function LookupForms({ dir }: { dir: Directory }) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [byPhone, setByPhone] = useState<Contact | null | undefined>(undefined);
  const [byName, setByName] = useState<string[] | null | undefined>(undefined);

  return (
    <div className="space-y-6">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setByPhone(dir.searchByNumber(phone));
        }}
      >
        <Label>Search by phone number</Label>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. 9988776655"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <Search className="size-4" />
          </Button>
        </div>
        {byPhone !== undefined &&
          (byPhone ? (
            <ContactRow contact={byPhone} />
          ) : (
            <EmptyResult text="No Contact" />
          ))}
      </form>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setByName(dir.searchByName(name));
        }}
      >
        <Label>Reverse-lookup by name</Label>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. Mahendra"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <Search className="size-4" />
          </Button>
        </div>
        {byName !== undefined &&
          (byName ? (
            <div className="flex flex-wrap gap-2 rounded-lg border bg-muted/40 p-3">
              {byName.map((n) => (
                <NumberBadge key={n} number={n} />
              ))}
            </div>
          ) : (
            <EmptyResult text="No Contact" />
          ))}
      </form>
    </div>
  );
}

function AddForm({ dir, onChange }: { dir: Directory; onChange: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const res = dir.add(name, phone);
        if (res.ok) {
          toast.success(res.message);
          setPhone("");
          onChange();
        } else {
          toast.error(res.message);
        }
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="add-name">Name</Label>
        <Input
          id="add-name"
          placeholder="Contact name"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="add-phone">Phone number</Label>
        <Input
          id="add-phone"
          placeholder="+91 98765 43210"
          value={phone}
          maxLength={30}
          onChange={(e) => setPhone(e.target.value)}
        />
        {phone.trim() && (
          <p className="text-xs text-muted-foreground">
            Normalised: {normalizeNumber(phone) || "—"}
          </p>
        )}
      </div>
      <Button type="submit" className="w-full">
        <UserPlus className="mr-1.5 size-4" /> Add Contact
      </Button>
      <p className="text-xs text-muted-foreground">
        Add the same name again with a new number to store multiple numbers per
        contact.
      </p>
    </form>
  );
}

function UpdateForm({
  dir,
  onChange,
}: {
  dir: Directory;
  onChange: () => void;
}) {
  const [oldNum, setOldNum] = useState("");
  const [newNum, setNewNum] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const res = dir.update(oldNum, newNum);
        if (res.ok) {
          toast.success(res.message);
          setOldNum("");
          setNewNum("");
          onChange();
        } else {
          toast.error(res.message);
        }
      }}
    >
      <Label>Update a number</Label>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          placeholder="Old number"
          value={oldNum}
          onChange={(e) => setOldNum(e.target.value)}
        />
        <Input
          placeholder="New number"
          value={newNum}
          onChange={(e) => setNewNum(e.target.value)}
        />
      </div>
      <Button type="submit" variant="secondary" className="w-full">
        <Pencil className="mr-1.5 size-4" /> Update Number
      </Button>
    </form>
  );
}

function DeleteForm({
  dir,
  onChange,
}: {
  dir: Directory;
  onChange: () => void;
}) {
  const [num, setNum] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const res = dir.delete(num);
        if (res.ok) {
          toast.success(res.message);
          setNum("");
          onChange();
        } else {
          toast.error(res.message);
        }
      }}
    >
      <Label>Delete a number</Label>
      <div className="flex gap-2">
        <Input
          placeholder="Number to delete"
          value={num}
          onChange={(e) => setNum(e.target.value)}
        />
        <Button type="submit" variant="destructive">
          <Trash2 className="size-4" />
        </Button>
      </div>
    </form>
  );
}

function ContactsPanel({ contacts }: { contacts: Contact[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="size-5" /> All Contacts
        </CardTitle>
        <CardDescription>
          Every contact with all of their numbers.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {contacts.length === 0 ? (
          <EmptyResult text="No contacts yet. Add one to get started." />
        ) : (
          <ul className="space-y-3">
            {contacts.map((c) => (
              <li key={c.name}>
                <ContactRow contact={c} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ContactRow({ contact }: { contact: Contact }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="mb-2 font-medium">{contact.name}</div>
      <div className="flex flex-wrap gap-2">
        {contact.numbers.map((n) => (
          <NumberBadge key={n} number={n} />
        ))}
      </div>
    </div>
  );
}

function NumberBadge({ number }: { number: string }) {
  return (
    <Badge variant="secondary" className="gap-1 font-normal tabular-nums">
      <Phone className="size-3" />
      {number}
    </Badge>
  );
}

function EmptyResult({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
