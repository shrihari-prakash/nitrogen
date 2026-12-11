import * as React from "react";
import { User } from "@/types/user";
import {
  CheckCircle2,
  AlertOctagon,
  Laptop,
  Smartphone,
  Tablet,
  Copy,
  Check,
  Search,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  RefreshCw,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import UAParser from "ua-parser-js";
import { useLoginHistory } from "@/hooks/api/use-users";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";

interface LoginHistoryProps {
  user: User;
}

interface LoginRecord {
  _id?: string;
  userAgent?: string;
  ipAddress?: string;
  success: boolean;
  reason?: string;
  source: "password" | "google" | string;
  targetId: string;
  createdAt: string;
}

const CopyIpButton = ({ ip }: { ip: string }) => {
  const [copied, setCopied] = React.useState(false);
  const { t } = useTranslation();

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(ip);
      setCopied(true);
      toast(t("message.copied-ip") || "IP address copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(t("message.copy-failed") || "Copy failed");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Copy IP Address"
      className="p-0.5 rounded text-muted-foreground/70 hover:text-foreground transition-colors"
    >
      {copied ? (
        <Check className="h-3 w-3 text-emerald-500" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
};

const parseUA = (uaString?: string) => {
  if (!uaString) {
    return {
      browserText: "Unknown Browser",
      osText: "Unknown OS",
      deviceText: "Desktop",
      deviceType: "desktop",
      raw: "",
    };
  }

  const parser = new UAParser(uaString);
  const result = parser.getResult();

  const browserName = result.browser.name || "";
  const browserVersion = result.browser.major || result.browser.version || "";
  const browserText = browserName
    ? `${browserName} ${browserVersion}`.trim()
    : "Web Browser";

  const osName = result.os.name || "";
  const osVersion = result.os.version || "";
  const osText = osName ? `${osName} ${osVersion}`.trim() : "Unknown OS";

  let deviceType = result.device.type || "desktop";
  if (
    result.os.name === "iOS" ||
    result.os.name === "Android" ||
    result.device.type === "mobile"
  ) {
    deviceType = "mobile";
  } else if (result.device.type === "tablet") {
    deviceType = "tablet";
  }

  const vendor = result.device.vendor || "";
  const model = result.device.model || "";
  let deviceText = "Desktop";
  if (vendor || model) {
    deviceText = `${vendor} ${model}`.trim();
  } else if (deviceType === "mobile") {
    deviceText = "Mobile Device";
  } else if (deviceType === "tablet") {
    deviceText = "Tablet Device";
  }

  return {
    browserText,
    osText,
    deviceText,
    deviceType,
    raw: uaString,
  };
};

const getDeviceIcon = (deviceType: string) => {
  switch (deviceType) {
    case "mobile":
      return <Smartphone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />;
    case "tablet":
      return <Tablet className="h-3.5 w-3.5 text-muted-foreground shrink-0" />;
    default:
      return <Laptop className="h-3.5 w-3.5 text-muted-foreground shrink-0" />;
  }
};

const formatAuthSource = (source?: string) => {
  if (!source) return "Password";
  if (source.toLowerCase() === "google") return "Google SSO";
  return source.charAt(0).toUpperCase() + source.slice(1);
};

const LoginHistoryRow = ({ entry }: { entry: LoginRecord }) => {
  const [expanded, setExpanded] = React.useState(false);
  const { t } = useTranslation();
  const ua = React.useMemo(() => parseUA(entry.userAgent), [entry.userAgent]);

  const recordDate = React.useMemo(() => {
    try {
      return new Date(entry.createdAt);
    } catch {
      return new Date();
    }
  }, [entry.createdAt]);

  const formattedDate = React.useMemo(() => {
    try {
      return format(recordDate, "MMM d, yyyy · h:mm a");
    } catch {
      return entry.createdAt;
    }
  }, [recordDate, entry.createdAt]);

  const fullDate = React.useMemo(() => {
    try {
      return format(recordDate, "MMM d, yyyy · h:mm:ss a");
    } catch {
      return entry.createdAt;
    }
  }, [recordDate, entry.createdAt]);

  const relativeTime = React.useMemo(() => {
    try {
      return formatDistanceToNow(recordDate, { addSuffix: true });
    } catch {
      return "";
    }
  }, [recordDate]);

  const isSuccess = entry.success;

  return (
    <div
      className={`px-6 py-3.5 transition-colors ${
        isSuccess
          ? "hover:bg-muted/30"
          : "bg-destructive/[0.03] hover:bg-destructive/[0.06]"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Status Icon */}
        <div className="mt-0.5 shrink-0">
          {isSuccess ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertOctagon className="h-4 w-4 text-destructive" />
          )}
        </div>

        {/* Main Content */}
        <div className="min-w-0 flex-1 space-y-1">
          {/* Primary Row: Event + Source + Reason | Timestamp */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
              <span className="text-sm font-medium text-foreground">
                {isSuccess
                  ? t("message.successful-login")
                  : t("message.failed-login-attempt")}
              </span>
              <span className="text-xs text-muted-foreground">
                · {formatAuthSource(entry.source)}
              </span>
              {!isSuccess && entry.reason && (
                <span className="text-xs font-mono text-destructive">
                  · {entry.reason}
                </span>
              )}
            </div>

            <span
              className="text-xs text-muted-foreground tabular-nums whitespace-nowrap shrink-0"
              title={relativeTime ? `${relativeTime} (${fullDate})` : fullDate}
            >
              {formattedDate}
            </span>
          </div>

          {/* Secondary Row: Browser/OS · IP | Details Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                {getDeviceIcon(ua.deviceType)}
                <span className="truncate">
                  {ua.browserText} · {ua.osText}
                  {ua.deviceText !== "Desktop" ? ` (${ua.deviceText})` : ""}
                </span>
              </span>

              <span aria-hidden="true">·</span>

              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <span>{entry.ipAddress || "Unknown IP"}</span>
                {entry.ipAddress && <CopyIpButton ip={entry.ipAddress} />}
              </span>
            </div>

            {entry.userAgent && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <span>{expanded ? "Hide details" : "Details"}</span>
                {expanded ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </button>
            )}
          </div>

          {/* Expanded Technical Details */}
          {expanded && entry.userAgent && (
            <div className="mt-2 pl-3 border-l-2 border-border text-[11px] font-mono text-muted-foreground space-y-1 pt-0.5">
              <div>
                <span className="text-foreground/70">User-Agent:</span>{" "}
                <span className="break-all select-all">{entry.userAgent}</span>
              </div>
              <div>
                <span className="text-foreground/70">Timestamp:</span>{" "}
                <span>{fullDate}</span>
              </div>
              {entry.targetId && (
                <div>
                  <span className="text-foreground/70">Target ID:</span>{" "}
                  <span className="select-all">{entry.targetId}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const LoginHistorySkeleton = () => (
  <div className="divide-y divide-border/50">
    {Array.from({ length: 4 }).map((_, idx) => (
      <div key={idx} className="px-6 py-3.5 flex items-start gap-3">
        <Skeleton className="h-4 w-4 rounded-full mt-0.5 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-3 w-64" />
        </div>
      </div>
    ))}
  </div>
);

export default function LoginHistory({ user }: LoginHistoryProps) {
  const { data: rawHistory = [], isLoading, isRefetching, refetch } = useLoginHistory(user._id);
  const { t } = useTranslation();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterType, setFilterType] = React.useState<"all" | "success" | "failed">("all");

  const loginHistory = React.useMemo(
    () => (rawHistory as LoginRecord[]) || [],
    [rawHistory]
  );

  const totalCount = loginHistory.length;
  const successCount = loginHistory.filter((item) => item.success).length;
  const failedCount = loginHistory.filter((item) => !item.success).length;

  const filteredHistory = React.useMemo(() => {
    return loginHistory.filter((entry) => {
      if (filterType === "success" && !entry.success) return false;
      if (filterType === "failed" && entry.success) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const ipMatch = entry.ipAddress?.toLowerCase().includes(q);
        const sourceMatch = entry.source?.toLowerCase().includes(q);
        const reasonMatch = entry.reason?.toLowerCase().includes(q);
        const uaMatch = entry.userAgent?.toLowerCase().includes(q);
        const statusMatch = entry.success
          ? "success".includes(q)
          : "failed".includes(q);

        if (!ipMatch && !sourceMatch && !reasonMatch && !uaMatch && !statusMatch) {
          return false;
        }
      }

      return true;
    });
  }, [loginHistory, filterType, searchQuery]);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Toolbar */}
      <div className="px-6 py-3 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={t("placeholder.search-login-history")}
            className="pl-8 pr-7 h-8 text-xs bg-background"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label={t("button.reset")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <div className="inline-flex items-center rounded-md bg-muted/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`px-2.5 py-1 rounded-sm transition-colors tabular-nums ${
                filterType === "all"
                  ? "bg-background text-foreground shadow-xs font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("filter.all")} {totalCount}
            </button>
            <button
              type="button"
              onClick={() => setFilterType("success")}
              className={`px-2.5 py-1 rounded-sm transition-colors tabular-nums ${
                filterType === "success"
                  ? "bg-background text-foreground shadow-xs font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("filter.success")} {successCount}
            </button>
            <button
              type="button"
              onClick={() => setFilterType("failed")}
              className={`px-2.5 py-1 rounded-sm transition-colors tabular-nums inline-flex items-center gap-1.5 ${
                filterType === "failed"
                  ? "bg-background text-foreground shadow-xs font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {failedCount > 0 && (
                <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
              )}
              <span>
                {t("filter.failed")} {failedCount}
              </span>
            </button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => refetch()}
            disabled={isRefetching || isLoading}
            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
            title={t("button.refresh")}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isRefetching ? "animate-spin text-primary" : ""
              }`}
            />
          </Button>
        </div>
      </div>

      {/* Scrollable Log List */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {isLoading ? (
          <LoginHistorySkeleton />
        ) : filteredHistory.length === 0 ? (
          <div className="py-10 px-6">
            <EmptyState
              title={
                searchQuery || filterType !== "all"
                  ? t("message.no-matching-logins")
                  : t("message.no-login-history")
              }
              description={
                searchQuery || filterType !== "all"
                  ? t("message.no-matching-logins-desc")
                  : t("message.no-login-history-desc")
              }
              icon={<ShieldAlert className="w-5 h-5 text-muted-foreground" />}
            >
              {(searchQuery || filterType !== "all") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setFilterType("all");
                  }}
                  className="mt-1 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  {t("button.reset")}
                </Button>
              )}
            </EmptyState>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filteredHistory.map((entry, index) => (
              <LoginHistoryRow
                key={entry._id || `${entry.createdAt}-${index}`}
                entry={entry}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
