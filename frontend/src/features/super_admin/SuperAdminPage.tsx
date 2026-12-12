import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAdminSources } from "@/api/admin";
import { ApiError } from "@/api/client";
import { useAuditLogs } from "@/api/governance";
import {
  useAdminJurisdictions,
  useAdminRoles,
  useAdminUsers,
  useAppConfig,
  useCreateAdminUser,
  useCreateDataSource,
  useCsvImport,
  useUpdateAppConfig,
  type CsvImportReport,
} from "@/api/superAdmin";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { EmptyState, LoadingState } from "@/components/common/StateView";

const userSchema = z.object({
  username: z.string().trim().min(3, "Minimum 3 characters"),
  email: z.string().email("Valid email required"),
  full_name: z.string().trim().min(2, "Full name required"),
  designation: z.string().optional(),
  password: z.string().min(10, "Minimum 10 characters"),
});

const sourceSchema = z.object({
  name: z.string().trim().min(3, "Source name required"),
  publisher: z.string().trim().min(2, "Publisher required"),
  source_type: z.enum([
    "official_portal",
    "government_order",
    "open_dataset",
    "field_record",
    "demo_seed",
  ]),
  base_url: z.string().url("Must be valid URL").or(z.literal("")),
  reuse_permitted: z.boolean(),
});

export function SuperAdminPage() {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<{
    type: "info" | "danger";
    text: string;
  } | null>(null);

  const usersQuery = useAdminUsers();
  const rolesQuery = useAdminRoles();
  const jurisdictionsQuery = useAdminJurisdictions();
  const sourcesQuery = useAdminSources();
  const auditQuery = useAuditLogs();
  const configQuery = useAppConfig();

  const createUser = useCreateAdminUser();
  const createSource = useCreateDataSource();
  const updateConfig = useUpdateAppConfig();
  const csvImport = useCsvImport();

  const [csvType, setCsvType] = useState<"panchayats" | "facilities">("panchayats");
  const [csvSource, setCsvSource] = useState("");
  const [csvVisibility, setCsvVisibility] = useState<"INTERNAL" | "DEMO">("INTERNAL");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvReport, setCsvReport] = useState<CsvImportReport | null>(null);
  const [staleDaysInput, setStaleDaysInput] = useState("90");

  const userForm = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
  });
  const sourceForm = useForm<z.infer<typeof sourceSchema>>({
    resolver: zodResolver(sourceSchema),
    defaultValues: { source_type: "official_portal", reuse_permitted: false, base_url: "" },
  });

  const handleCsvRun = async (dryRun: boolean) => {
    if (!csvFile || !csvSource) {
      setFeedback({ type: "danger", text: "Select both a DataSource and a CSV file." });
      return;
    }
    setFeedback(null);
    try {
      const report = await csvImport.mutateAsync({
        importType: csvType,
        sourceId: csvSource,
        visibility: csvVisibility,
        dryRun,
        file: csvFile,
      });
      setCsvReport(report);
    } catch (err) {
      setFeedback({
        type: "danger",
        text: err instanceof ApiError ? err.message : "CSV import failed.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">
          {t("adminPortal.superTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {t("adminPortal.superSubtitle")}
        </p>
      </div>

      <Alert variant="warning">
        Governance guard active: Platform Super Admins cannot approve or publish
        government records. Approval authority rests strictly with authorized Block and
        District reviewers.
      </Alert>

      {feedback && (
        <Alert variant={feedback.type === "danger" ? "danger" : "info"}>
          {feedback.text}
        </Alert>
      )}

      <Tabs defaultValue="users" onValueChange={() => setFeedback(null)}>
        <TabsList>
          <TabsTrigger value="users">Users &amp; Jurisdictions</TabsTrigger>
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="import">CSV Import</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Create Authorized Account</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={userForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createUser.mutateAsync(values);
                    userForm.reset();
                    setFeedback({ type: "info", text: "User created." });
                  } catch (err) {
                    setFeedback({
                      type: "danger",
                      text: err instanceof ApiError ? err.message : "Failed to create user.",
                    });
                  }
                })}
                className="grid gap-3 sm:grid-cols-2"
              >
                <div>
                  <Input placeholder="Username" {...userForm.register("username")} />
                  {userForm.formState.errors.username && (
                    <p className="text-xs text-red-700 mt-1">
                      {userForm.formState.errors.username.message}
                    </p>
                  )}
                </div>
                <div>
                  <Input placeholder="Email" {...userForm.register("email")} />
                  {userForm.formState.errors.email && (
                    <p className="text-xs text-red-700 mt-1">
                      {userForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <Input placeholder="Full Name" {...userForm.register("full_name")} />
                </div>
                <div>
                  <Input placeholder="Designation" {...userForm.register("designation")} />
                </div>
                <div>
                  <Input
                    type="password"
                    placeholder="Password (min 10 chars)"
                    {...userForm.register("password")}
                  />
                  {userForm.formState.errors.password && (
                    <p className="text-xs text-red-700 mt-1">
                      {userForm.formState.errors.password.message}
                    </p>
                  )}
                </div>
                <div>
                  <Button type="submit" disabled={createUser.isPending}>
                    Create User
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Role Authority Policy</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2 text-xs">
              {rolesQuery.data?.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <span className="font-medium text-navy-800">{r.name}</span>
                  <Badge variant={r.can_approve_records ? "verified" : "neutral"}>
                    {r.can_approve_records ? "Can Approve" : "No Approval Rights"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Users ({usersQuery.data?.length ?? 0}) &amp; Active Jurisdictions (
                {jurisdictionsQuery.data?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {usersQuery.isLoading ? (
                <LoadingState />
              ) : (
                <Table className="text-xs">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Full Name</TableHead>
                      <TableHead>Roles</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usersQuery.data?.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium text-navy-800">{u.username}</TableCell>
                        <TableCell>{u.full_name}</TableCell>
                        <TableCell>{u.roles.join(", ") || "None"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sources" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Register Data Source</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={sourceForm.handleSubmit(async (values) => {
                  setFeedback(null);
                  try {
                    await createSource.mutateAsync(values);
                    sourceForm.reset({
                      source_type: "official_portal",
                      reuse_permitted: false,
                      base_url: "",
                    });
                    setFeedback({ type: "info", text: "Data source registered." });
                  } catch (err) {
                    setFeedback({
                      type: "danger",
                      text: err instanceof ApiError ? err.message : "Failed to register source.",
                    });
                  }
                })}
                className="grid gap-3 sm:grid-cols-2"
              >
                <Input placeholder="Source Name" {...sourceForm.register("name")} />
                <Input placeholder="Publisher" {...sourceForm.register("publisher")} />
                <select
                  {...sourceForm.register("source_type")}
                  className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="official_portal">Official Government Portal</option>
                  <option value="government_order">Government Order</option>
                  <option value="open_dataset">Open Dataset</option>
                  <option value="field_record">Field Record</option>
                  <option value="demo_seed">Demo Seed</option>
                </select>
                <Input placeholder="Base URL (optional)" {...sourceForm.register("base_url")} />
                <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" {...sourceForm.register("reuse_permitted")} />
                  <span>Reuse permitted under source terms</span>
                </label>
                <div>
                  <Button type="submit" disabled={createSource.isPending}>
                    Add Source
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            {sourcesQuery.data?.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-4 text-sm space-y-1">
                  <div className="font-semibold text-navy-800">{s.name}</div>
                  <div className="text-xs text-slate-600">
                    {s.publisher} • {s.source_type}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="import">
          <Card>
          <CardHeader>
            <CardTitle>CSV Bulk Import (Draft Records Only)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Import type"
                value={csvType}
                onChange={(e) => setCsvType(e.target.value as "panchayats" | "facilities")}
                className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="panchayats">Village Panchayats</option>
                <option value="facilities">Public Facilities</option>
              </select>
              <select
                aria-label="Data source"
                value={csvSource}
                onChange={(e) => setCsvSource(e.target.value)}
                className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="">Select DataSource...</option>
                {sourcesQuery.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Import visibility"
                value={csvVisibility}
                onChange={(e) => setCsvVisibility(e.target.value as "INTERNAL" | "DEMO")}
                className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="INTERNAL">INTERNAL (Draft)</option>
                <option value="DEMO">DEMO (Draft)</option>
              </select>
            </div>

            <input
              type="file"
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
              className="block text-xs text-slate-700"
            />

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={csvImport.isPending}
                onClick={() => handleCsvRun(true)}
              >
                Validate CSV (Dry Run)
              </Button>
              <Button
                type="button"
                disabled={csvImport.isPending}
                onClick={() => handleCsvRun(false)}
              >
                Import Valid Rows as Drafts
              </Button>
            </div>

            {csvReport && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <div className="font-semibold text-navy-800">
                  Validation Report — Total: {csvReport.total_rows} | Valid:{" "}
                  {csvReport.valid_rows} | Errors: {csvReport.error_rows} | Created:{" "}
                  {csvReport.created_count}
                </div>
                {csvReport.errors.length > 0 && (
                  <ul className="list-disc list-inside text-red-700 space-y-0.5">
                    {csvReport.errors.map((e, idx) => (
                      <li key={idx}>
                        Row {e.row}: {e.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        </TabsContent>

        <TabsContent value="audit">
        <Card>
          <CardHeader>
            <CardTitle>Immutable Audit Log</CardTitle>
          </CardHeader>
          <CardContent>
            {!auditQuery.data?.results.length ? (
              <EmptyState />
            ) : (
              <Table className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Entity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditQuery.data.results.map((ev) => (
                    <TableRow key={ev.id}>
                      <TableCell>
                        {new Date(ev.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium">
                        {ev.actor_username ?? "System"}
                      </TableCell>
                      <TableCell>{ev.actor_role || "—"}</TableCell>
                      <TableCell>
                        <Badge variant="neutral">{ev.action}</Badge>
                      </TableCell>
                      <TableCell>{ev.entity_type}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        </TabsContent>

        <TabsContent value="config">
        <Card>
          <CardHeader>
            <CardTitle>Application Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Stale Record Threshold (Days)
                </label>
                <Input
                  type="number"
                  min={7}
                  value={staleDaysInput}
                  onChange={(e) => setStaleDaysInput(e.target.value)}
                  className="w-36"
                />
              </div>
              <Button
                onClick={async () => {
                  const days = Number(staleDaysInput) || 90;
                  await updateConfig.mutateAsync({
                    key: "stale_record_days",
                    value: { days },
                  });
                  setFeedback({ type: "info", text: "Configuration saved." });
                }}
              >
                Update Threshold
              </Button>
            </div>

            <div className="space-y-1 text-xs text-slate-600">
              {configQuery.data?.map((c) => (
                <div key={c.key}>
                  <code>{c.key}</code>: <code>{JSON.stringify(c.value)}</code>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
