import * as React from "react";
import type { Passkey } from "liquid-js-sdk";
import { User } from "@/types/user";
import {
  Fingerprint,
  Trash2,
  RefreshCw,
  Search,
  RotateCcw,
  ShieldAlert,
  Cloud,
  Laptop,
  Usb,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { format, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useUserPasskeys } from "@/hooks/api/use-users";
import { useDeleteUserPasskey } from "@/hooks/api/use-user-mutations";
import usePermissions from "@/hooks/use-permissions";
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
    formatted: format(date, "MMM d, yyyy"),
    full: format(date, "MMM d, yyyy · h:mm a"),
    relative: formatDistanceToNow(date, { addSuffix: true }),
  };
};

const PasskeyRow = ({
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
  const transportsText =
    passkey.transports && passkey.transports.length > 0
      ? passkey.transports.join(", ")
      : null;

  return (
    <div className="px-6 py-3.5 hover:bg-muted/30 transition-colors">
      <div className="flex items-start justify-between gap-4">
        {/* Left: Icon + Details */}
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {isMultiDevice ? (
            <Laptop className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          ) : (
            <Usb className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm font-medium text-foreground truncate">
                {displayName}
              </span>
              {passkey.backedUp ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <Cloud className="h-3 w-3" />
                  {t("label.passkey-backed-up")}
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground">
                  {t("label.passkey-not-backed-up")}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
              <span>
                {isMultiDevice
                  ? t("label.passkey-multi-device")
                  : t("label.passkey-single-device")}
              </span>
              {transportsText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] lowercase">
                    {transportsText}
                  </span>
                </>
              )}
              {createdInfo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span title={createdInfo.full || createdInfo.relative}>
                    {t("label.passkey-created")} {createdInfo.formatted}
                  </span>
                </>
              )}
              <span className="sm:hidden" aria-hidden="true">
                ·
              </span>
              <span
                className="sm:hidden"
                title={lastUsedInfo?.full || undefined}
              >
                {lastUsedInfo
                  ? `${t("label.passkey-last-used")} ${lastUsedInfo.relative}`
                  : t("label.passkey-never-used")}
              </span>
            </div>

            <p className="text-[11px] font-mono text-muted-foreground/70 truncate select-all">
              {passkey._id}
            </p>
          </div>
        </div>

        {/* Right: Last Used & Revoke Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className="hidden sm:inline-block text-xs text-muted-foreground tabular-nums text-right"
            title={lastUsedInfo?.full || undefined}
          >
            {lastUsedInfo
              ? `${t("label.passkey-last-used")} ${lastUsedInfo.relative}`
              : t("label.passkey-never-used")}
          </span>

          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={isDeleting}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  title={t("action.delete-passkey")}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {t("message.delete-passkey-title", { name: displayName })}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("message.delete-passkey-desc")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("button.cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(passkey)}
                    disabled={isDeleting}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {t("button.delete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
    </div>
  );
};

const PasskeysSkeleton = () => (
  <div className="divide-y divide-border/50">
    {Array.from({ length: 3 }).map((_, idx) => (
      <div key={idx} className="px-6 py-3.5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Skeleton className="h-4 w-4 rounded mt-0.5 shrink-0" />
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-3 w-64" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
        <Skeleton className="h-8 w-8 rounded shrink-0" />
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
    <div className="flex flex-col flex-1 min-h-0">
      {/* Toolbar */}
      <div className="px-6 py-3 border-b border-border/50 bg-muted/20 flex items-center gap-2.5 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={t("placeholder.search-passkeys")}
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

        <span className="text-xs text-muted-foreground tabular-nums shrink-0 px-1">
          {t("label.passkeys-count", { count: passkeys.length })}
        </span>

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

      {/* Scrollable List */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {isLoading ? (
          <PasskeysSkeleton />
        ) : isError ? (
          <div className="py-10 px-6">
            <EmptyState
              title={t("error.passkey-load-failed")}
              description={t("error.load-failed")}
              icon={<ShieldAlert className="w-5 h-5 text-destructive" />}
            >
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="mt-1 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                {t("button.refresh")}
              </Button>
            </EmptyState>
          </div>
        ) : filteredPasskeys.length === 0 ? (
          <div className="py-10 px-6">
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
              icon={<Fingerprint className="w-5 h-5 text-muted-foreground" />}
            >
              {searchQuery && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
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
            {filteredPasskeys.map((passkey) => (
              <PasskeyRow
                key={passkey._id}
                passkey={passkey}
                canDelete={canDelete}
                isDeleting={isDeleting}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
