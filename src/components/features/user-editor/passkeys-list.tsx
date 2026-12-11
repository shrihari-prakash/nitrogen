import * as React from "react";
import type { Passkey } from "liquid-js-sdk";
import { User } from "@/types/user";
import {
  Fingerprint,
  KeyRound,
  Trash2,
  RefreshCw,
  Search,
  Clock,
  RotateCcw,
  ShieldAlert,
  Cloud,
  HardDrive,
  Laptop,
  Usb,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useUserPasskeys } from "@/hooks/api/use-users";
import { useDeleteUserPasskey } from "@/hooks/api/use-user-mutations";
import usePermissions from "@/hooks/use-permissions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface PasskeysListProps {
  user: User;
}

const formatTimestamp = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { formatted: value, relative: "" };
  }
  return {
    formatted: format(date, "MMM d, yyyy • h:mm a"),
    relative: formatDistanceToNow(date, { addSuffix: true }),
  };
};

const PasskeyCard = ({
  passkey,
  canDelete,
  isDeleting,
  onDelete,
}: {
  passkey: Passkey;
  canDelete: boolean;
  isDeleting: boolean;
  onDelete: (passkey: Passkey) => Promise<void>;
}) => {
  const { t } = useTranslation();
  const displayName = passkey.name || "Unnamed Passkey";
  const createdInfo = React.useMemo(
    () => formatTimestamp(passkey.createdAt),
    [passkey.createdAt]
  );
  const lastUsedInfo = React.useMemo(
    () => formatTimestamp(passkey.lastUsedAt),
    [passkey.lastUsedAt]
  );
  const isMultiDevice = passkey.deviceType === "multiDevice";

  return (
    <div className="rounded-xl border border-border/70 bg-card/70 hover:border-border hover:shadow-xs transition-all duration-200 overflow-hidden">
      <div className="p-3.5 sm:p-4 space-y-3">
        {/* Top Row: Name, Badges, Delete */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 text-primary border border-primary/20 shrink-0 mt-0.5">
              <Fingerprint className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-foreground truncate">
                  {displayName}
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] px-1.5 py-0 font-medium bg-muted/50 border-border/70 flex items-center gap-1"
                >
                  {isMultiDevice ? (
                    <Laptop className="h-2.5 w-2.5 text-primary" />
                  ) : (
                    <Usb className="h-2.5 w-2.5 text-muted-foreground" />
                  )}
                  {isMultiDevice
                    ? t("label.passkey-multi-device")
                    : t("label.passkey-single-device")}
                </Badge>
                <Badge
                  variant="outline"
                  className={`text-[10px] px-1.5 py-0 font-medium flex items-center gap-1 ${
                    passkey.backedUp
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-border/70 bg-muted/40 text-muted-foreground"
                  }`}
                >
                  {passkey.backedUp ? (
                    <Cloud className="h-2.5 w-2.5" />
                  ) : (
                    <HardDrive className="h-2.5 w-2.5" />
                  )}
                  {passkey.backedUp
                    ? t("label.passkey-backed-up")
                    : t("label.passkey-not-backed-up")}
                </Badge>
              </div>
              <p className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                {passkey._id}
              </p>
            </div>
          </div>

          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={isDeleting}
                  className="h-8 w-8 rounded-lg border-border/70 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-colors shrink-0"
                  title={t("action.delete-passkey")}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-2xl border-border/80">
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {t("message.delete-passkey-title", { name: displayName })}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("message.delete-passkey-desc")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl">
                    {t("button.cancel")}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(passkey)}
                    disabled={isDeleting}
                    className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {t("button.delete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {/* Transports */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 border border-border/50">
            <KeyRound className="h-4 w-4 text-primary shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                {t("label.passkey-transports")}
              </p>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {passkey.transports && passkey.transports.length > 0 ? (
                  passkey.transports.map((transport) => (
                    <Badge
                      key={transport}
                      variant="secondary"
                      className="text-[10px] px-1.5 py-0 font-mono lowercase"
                    >
                      {transport}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </div>
            </div>
          </div>

          {/* Registered At */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 border border-border/50">
            <Clock className="h-4 w-4 text-primary shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                {t("label.passkey-created")}
              </p>
              <p
                className="font-mono text-[11px] font-medium text-foreground truncate mt-0.5"
                title={createdInfo?.relative || undefined}
              >
                {createdInfo?.formatted || "—"}
              </p>
            </div>
          </div>

          {/* Last Used At */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 border border-border/50">
            <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                {t("label.passkey-last-used")}
              </p>
              <p
                className="font-mono text-[11px] font-medium text-foreground truncate mt-0.5"
                title={lastUsedInfo?.formatted || undefined}
              >
                {lastUsedInfo?.relative || t("label.passkey-never-used")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const PasskeysSkeleton = () => (
  <div className="space-y-3 animate-in fade-in-50 duration-200">
    {Array.from({ length: 2 }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-xl border border-border/60 bg-card p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

export default function PasskeysList({ user }: PasskeysListProps) {
  const {
    data: passkeys = [],
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useUserPasskeys(user._id);
  const { mutateAsync: deletePasskey, isPending: isDeleting } =
    useDeleteUserPasskey();
  const { isPermissionAllowed } = usePermissions();
  const { t } = useTranslation();

  const [searchQuery, setSearchQuery] = React.useState("");

  const canDelete = isPermissionAllowed("admin:profile:passkey:write");

  const filteredPasskeys = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return passkeys;

    return passkeys.filter((pk) => {
      const nameMatch = pk.name?.toLowerCase().includes(q);
      const idMatch = pk._id?.toLowerCase().includes(q);
      const deviceMatch = pk.deviceType?.toLowerCase().includes(q);
      const transportMatch = pk.transports?.some((tr) =>
        tr.toLowerCase().includes(q)
      );
      return nameMatch || idMatch || deviceMatch || transportMatch;
    });
  }, [passkeys, searchQuery]);

  const handleDelete = async (passkey: Passkey) => {
    const promise = deletePasskey({
      passkeyId: passkey._id,
      userId: user._id,
    });
    toast.promise(promise, {
      loading: t("message.deleting-passkey"),
      success: t("message.passkey-deleted"),
      error: (err: any) =>
        err?.message || t("error.passkey-delete-failed"),
    });
    await promise;
  };

  return (
    <div className="space-y-3.5">
      {/* Search & Refresh Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={t("placeholder.search-passkeys")}
            className="pl-8 text-xs h-9 bg-card border-border/70 rounded-lg"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 justify-between sm:justify-end shrink-0">
          <Badge
            variant="secondary"
            className="text-xs font-medium px-2.5 py-1 rounded-lg"
          >
            {t("label.passkeys-count", { count: passkeys.length })}
          </Badge>

          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isRefetching || isLoading}
            className="h-9 w-9 shrink-0 rounded-lg"
            title={t("button.refresh")}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isRefetching ? "animate-spin text-primary" : "text-muted-foreground"
              }`}
            />
          </Button>
        </div>
      </div>

      {/* Passkeys List */}
      <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
        {isLoading ? (
          <PasskeysSkeleton />
        ) : isError ? (
          <div className="py-8">
            <EmptyState
              title={t("error.passkey-load-failed")}
              description={t("error.load-failed")}
              icon={<ShieldAlert className="w-6 h-6 text-destructive" />}
            >
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="mt-2 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                {t("button.refresh")}
              </Button>
            </EmptyState>
          </div>
        ) : filteredPasskeys.length === 0 ? (
          <div className="py-8">
            <EmptyState
              title={
                searchQuery
                  ? t("message.no-matching-passkeys")
                  : t("message.no-passkeys")
              }
              description={
                searchQuery
                  ? t("message.no-matching-passkeys-desc")
                  : t("message.no-passkeys-desc")
              }
              icon={<Fingerprint className="w-6 h-6 text-muted-foreground" />}
            >
              {searchQuery && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                  className="mt-2 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  {t("button.reset")}
                </Button>
              )}
            </EmptyState>
          </div>
        ) : (
          filteredPasskeys.map((passkey) => (
            <PasskeyCard
              key={passkey._id}
              passkey={passkey}
              canDelete={canDelete}
              isDeleting={isDeleting}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}
