import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, RefreshCw, Search, X } from "lucide-react";
import {
  useSystemStats,
  useSystemHealth,
  useSystemVersion,
  useSystemSettingsList,
} from "@/hooks/api/use-system-telemetry";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatUptime(seconds?: number): string {
  if (seconds === undefined || seconds === null) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0 || d > 0) parts.push(`${h}h`);
  if (m > 0 || h > 0 || d > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(" ");
}

function SettingValue({ value }: { value: unknown }) {
  if (typeof value === "boolean") {
    return (
      <Badge
        variant={value ? "default" : "secondary"}
        className="font-mono text-[11px] font-medium"
      >
        {value ? "true" : "false"}
      </Badge>
    );
  }

  if (typeof value === "number") {
    return (
      <span className="font-mono text-xs text-foreground">{value}</span>
    );
  }

  if (typeof value === "object" && value !== null) {
    return (
      <code className="font-mono text-xs text-muted-foreground bg-muted/60 px-2 py-0.5 rounded break-all">
        {JSON.stringify(value)}
      </code>
    );
  }

  return (
    <span className="font-mono text-xs text-muted-foreground break-all">
      {String(value)}
    </span>
  );
}

export default function SystemTelemetry() {
  const { t } = useTranslation();
  const [refreshInterval, setRefreshInterval] = useState<number | false>(30000);
  const [settingsFilter, setSettingsFilter] = useState("");

  const {
    data: stats,
    isLoading: isStatsLoading,
    isRefetching: isStatsRefetching,
    refetch: refetchStats,
    error: statsError,
  } = useSystemStats(refreshInterval);

  const {
    data: health,
    isLoading: isHealthLoading,
    refetch: refetchHealth,
  } = useSystemHealth();
  const { data: version } = useSystemVersion();
  const { data: settings, isLoading: isSettingsLoading } =
    useSystemSettingsList();

  const handleManualRefresh = () => {
    refetchStats();
    refetchHealth();
  };

  const handleIntervalChange = (value: string) => {
    setRefreshInterval(value === "off" ? false : Number(value));
  };

  const heapUsed = stats?.heapUsed ?? 0;
  const heapTotal = stats?.heapTotal ?? 0;
  const heapLimit = stats?.heapLimit ?? heapTotal;
  const rss = stats?.rss ?? 0;
  const systemTotalMemory = stats?.systemTotalMemory ?? 0;
  const memoryPercentage =
    heapLimit > 0 ? Math.min(100, Math.round((heapUsed / heapLimit) * 100)) : 0;

  const isHealthy = health === "UP";
  const rawRequests = stats?.requestsHandled ?? stats?.requestCount;
  const isRequestCountingEnabled = typeof rawRequests === "number";

  const filteredSettings = Object.entries(settings || {}).filter(
    ([key, val]) => {
      if (!settingsFilter) return true;
      const query = settingsFilter.toLowerCase();
      const strVal = typeof val === "object" ? JSON.stringify(val) : String(val);
      return (
        key.toLowerCase().includes(query) ||
        strVal.toLowerCase().includes(query)
      );
    }
  );

  const specItems = [
    {
      label: t("label.processor"),
      value: stats?.cpuMake
        ? `${stats.cpuMake}${stats.cpuCount ? ` (${stats.cpuCount} cores)` : ""}`
        : "—",
    },
    {
      label: t("label.platform"),
      value: stats?.platform
        ? `${stats.platform}${stats.arch ? ` (${stats.arch})` : ""}`
        : "—",
      mono: true,
    },
    {
      label: t("label.node-version"),
      value: stats?.nodeVersion || "—",
      mono: true,
    },
    {
      label: t("label.committed-pool"),
      value: stats ? `${heapTotal} MB` : "—",
      mono: true,
    },
    {
      label: t("label.process-rss"),
      value: rss ? `${rss} MB` : "—",
      mono: true,
    },
    {
      label: t("label.system-ram"),
      value: systemTotalMemory ? `${systemTotalMemory} MB` : "—",
      mono: true,
    },
    ...(stats?.loadAvg?.length
      ? [
          {
            label: t("label.load-avg"),
            value: stats.loadAvg.join(" / "),
            mono: true,
          },
        ]
      : []),
  ];

  return (
    <div className="p-4 md:p-8 space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Status & Refresh Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 rounded-full shrink-0 ${
              isHealthLoading
                ? "bg-muted-foreground/50"
                : isHealthy
                  ? "bg-emerald-500"
                  : "bg-destructive"
            }`}
          />
          <span className="text-sm font-medium text-foreground">
            {isHealthLoading
              ? "Checking status..."
              : isHealthy
                ? t("label.system-operational")
                : t("label.system-degraded")}
          </span>
          {version ? (
            <span className="text-xs text-muted-foreground font-mono">
              v{version}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={refreshInterval === false ? "off" : String(refreshInterval)}
            onValueChange={handleIntervalChange}
          >
            <SelectTrigger
              className="h-8 w-auto min-w-[160px] gap-2 whitespace-nowrap text-xs"
              aria-label={t("label.auto-refresh")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30000">
                {t("label.auto-refresh")}: 30s
              </SelectItem>
              <SelectItem value="60000">
                {t("label.auto-refresh")}: 60s
              </SelectItem>
              <SelectItem value="300000">
                {t("label.auto-refresh")}: 5m
              </SelectItem>
              <SelectItem value="off">
                {t("label.auto-refresh")}: {t("label.paused")}
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleManualRefresh}
            disabled={isStatsRefetching}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isStatsRefetching ? "animate-spin" : ""}`}
            />
            <span>{t("button.refresh")}</span>
          </Button>
        </div>
      </div>

      {statsError ? (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {t("error.telemetry-failed")}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              {t("label.health")}
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold tracking-tight text-foreground">
                {isHealthLoading ? "—" : health || "N/A"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t("label.liquid-version")} v{version || "0.0.0"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              {t("label.uptime")}
            </p>
            {isStatsLoading ? (
              <Skeleton className="h-8 w-28" />
            ) : (
              <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {formatUptime(stats?.upTime)}
              </p>
            )}
            <p className="text-xs text-muted-foreground font-mono">
              PID {stats?.processId ?? "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                {t("label.heap-memory")}
              </p>
              <span className="text-xs font-mono text-muted-foreground">
                {memoryPercentage}%
              </span>
            </div>
            {isStatsLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {heapUsed} MB
                </span>
                <span className="text-xs text-muted-foreground">
                  / {heapLimit ? `${heapLimit} MB` : "N/A"}
                </span>
              </div>
            )}
            <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  memoryPercentage > 85 ? "bg-destructive" : "bg-primary"
                }`}
                style={{ width: `${memoryPercentage}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              {t("label.requests-handled")}
            </p>
            {isStatsLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {isRequestCountingEnabled
                  ? rawRequests.toLocaleString()
                  : t("label.disabled")}
              </p>
            )}
            <p className="text-xs text-muted-foreground font-mono">
              {stats?.loadAvg?.length
                ? `Load ${stats.loadAvg.join(" / ")}`
                : stats?.nodeVersion
                  ? `Node ${stats.nodeVersion}`
                  : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Host & Runtime Details */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-sm font-semibold">
            {t("heading.host-runtime")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isStatsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-1.5">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-36" />
                </div>
              ))}
            </div>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
              {specItems.map((item) => (
                <div key={item.label} className="space-y-0.5 min-w-0">
                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                  <dd
                    className={`text-sm font-medium text-foreground break-words ${
                      item.mono ? "font-mono" : ""
                    }`}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      {/* System Settings Table */}
      <Card>
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-semibold">
                  {t("heading.system-settings")}
                </CardTitle>
                {!isSettingsLoading && settings ? (
                  <Badge variant="secondary" className="font-mono text-[11px]">
                    {filteredSettings.length}
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="text-xs">
                {t("message.system-settings-description")}
              </CardDescription>
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("label.search-settings")}
                value={settingsFilter}
                onChange={(e) => setSettingsFilter(e.target.value)}
                className="pl-9 pr-8 text-xs h-9"
              />
              {settingsFilter ? (
                <button
                  type="button"
                  onClick={() => setSettingsFilter("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isSettingsLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          ) : filteredSettings.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              {settingsFilter
                ? t("message.no-settings-matching")
                : t("message.no-settings-found")}
            </div>
          ) : (
            <div className="max-h-[420px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10 border-b border-border/60">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-1/2 text-xs font-medium">
                      {t("label.parameter")}
                    </TableHead>
                    <TableHead className="w-1/2 text-xs font-medium">
                      {t("label.value")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSettings.map(([key, value]) => (
                    <TableRow key={key}>
                      <TableCell className="font-mono text-xs font-medium text-foreground align-top break-all">
                        {key}
                      </TableCell>
                      <TableCell className="align-top">
                        <SettingValue value={value} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
