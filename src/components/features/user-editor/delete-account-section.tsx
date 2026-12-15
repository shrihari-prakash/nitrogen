import { useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { AlertTriangle, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MeContext from "@/context/me-context";
import RolesContext from "@/context/roles-context";
import { useDeleteUser } from "@/hooks/api/use-user-mutations";
import { Role } from "@/types/role";
import { User } from "@/types/user";

const FINAL_STEP_COUNTDOWN_SECONDS = 3;

export default function DeleteAccountSection({ user }: { user: User }) {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const { me } = useContext(MeContext);
  const { roles } = useContext(RolesContext);
  const { mutateAsync: deleteUser, isPending } = useDeleteUser();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [permanent, setPermanent] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmationInput, setConfirmationInput] = useState("");
  const [countdown, setCountdown] = useState(FINAL_STEP_COUNTDOWN_SECONDS);

  const isAlreadySoftDeleted = Boolean(
    (user as User & { isDeleted?: boolean }).isDeleted || user.deleted
  );

  const isSelf = Boolean(me && (me as User)._id === user._id);

  const hasHigherRank = useMemo(() => {
    if (!me) return false;
    const currentUser = me as User;
    if (currentUser.role === "super_admin") return true;
    if (!roles || !currentUser.role || !user.role) return true;

    const roleList = roles as unknown as Role[];
    const myRole = roleList.find((r) => r.id === currentUser.role);
    const targetRole = roleList.find((r) => r.id === user.role);
    if (!myRole || !targetRole) return true;

    return myRole.ranking < targetRole.ranking;
  }, [me, roles, user.role]);

  const identifier = user.username || user.email || user._id;
  const expectedPhrase = `DELETE ${identifier}`;
  const isPhraseValid = confirmationInput === expectedPhrase;
  const canProceedToStep2 = acknowledged && isPhraseValid;

  const resetDialogState = () => {
    setStep(1);
    setPermanent(isAlreadySoftDeleted);
    setAcknowledged(false);
    setConfirmationInput("");
    setCountdown(FINAL_STEP_COUNTDOWN_SECONDS);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) return;
    setOpen(nextOpen);
    if (nextOpen) {
      resetDialogState();
    }
  };

  useEffect(() => {
    if (!open || step !== 2) return;
    setCountdown(FINAL_STEP_COUNTDOWN_SECONDS);
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [open, step]);

  const handleDelete = async () => {
    if (countdown > 0 || isPending) return;
    const isPermanentDelete = isAlreadySoftDeleted || permanent;

    const promise = deleteUser({
      target: user._id,
      permanent: isPermanentDelete,
    });

    toast.promise(promise, {
      loading: t("message.deleting-account"),
      success: isPermanentDelete
        ? t("message.account-permanently-deleted")
        : t("message.account-soft-deleted"),
      error: (err: any) => err?.message || t("error.account-delete-failed"),
    });

    await promise;
    setOpen(false);
    setLocation("/users");
  };

  const disabledReason = isSelf
    ? t("message.delete-account-self-disabled")
    : !hasHigherRank
      ? t("message.delete-account-rank-disabled")
      : null;

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    user.name ||
    identifier;

  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-3">
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            {t("heading.delete-account")}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t("message.danger-zone-description")}
          </p>
          {disabledReason && (
            <p className="text-xs text-destructive pt-1">{disabledReason}</p>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={Boolean(disabledReason)}
              className="gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("button.delete-account")}
            </Button>
          </DialogTrigger>

          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {step === 1
                  ? t("heading.confirm-account-deletion")
                  : t("heading.final-deletion-confirmation")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {displayName} · <span className="font-mono">@{identifier}</span>
              </DialogDescription>
            </DialogHeader>

            {step === 1 ? (
              <div className="space-y-4 py-1">
                <div className="rounded-lg border border-border/70 bg-muted/40 p-3 text-xs space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t("label.username")}
                    </span>
                    <span className="font-mono text-foreground">
                      {user.username || "-"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t("label.email")}
                    </span>
                    <span className="font-mono text-foreground truncate">
                      {user.email || "-"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">
                      {t("label.id")}
                    </span>
                    <span className="font-mono text-foreground">{user._id}</span>
                  </div>
                </div>

                {isAlreadySoftDeleted ? (
                  <Alert variant="destructive">
                    <AlertDescription className="text-xs">
                      {t("message.delete-account-already-soft-deleted")}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPermanent(false)}
                      className={`w-full text-left rounded-lg border p-3 transition-colors ${
                        !permanent
                          ? "border-foreground/40 bg-muted/50"
                          : "border-border/60 hover:bg-muted/30"
                      }`}
                    >
                      <p className="text-xs font-medium text-foreground">
                        {t("label.soft-delete")}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t("message.soft-delete-description")}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPermanent(true)}
                      className={`w-full text-left rounded-lg border p-3 transition-colors ${
                        permanent
                          ? "border-destructive/60 bg-destructive/10"
                          : "border-border/60 hover:bg-muted/30"
                      }`}
                    >
                      <p className="text-xs font-medium text-destructive">
                        {t("label.permanent-delete")}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t("message.permanent-delete-description")}
                      </p>
                    </button>
                  </div>
                )}

                {(permanent || isAlreadySoftDeleted) && (
                  <Alert variant="destructive">
                    <AlertDescription className="text-xs">
                      {t("message.permanent-delete-warning")}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex items-start gap-2.5 pt-1">
                  <Checkbox
                    id="delete-account-acknowledge"
                    checked={acknowledged}
                    onCheckedChange={(checked) =>
                      setAcknowledged(checked === true)
                    }
                    className="mt-0.5"
                  />
                  <Label
                    htmlFor="delete-account-acknowledge"
                    className="text-xs font-normal text-muted-foreground leading-relaxed cursor-pointer"
                  >
                    {t("message.delete-account-acknowledge")}
                  </Label>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="delete-account-phrase"
                    className="text-xs font-medium text-foreground"
                  >
                    {t("message.delete-account-type-phrase", {
                      phrase: expectedPhrase,
                    })}
                  </Label>
                  <Input
                    id="delete-account-phrase"
                    value={confirmationInput}
                    onChange={(e) => setConfirmationInput(e.target.value)}
                    onPaste={(e) => e.preventDefault()}
                    placeholder={expectedPhrase}
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <Alert variant="destructive">
                  <AlertDescription className="text-xs leading-relaxed">
                    {t("message.delete-account-final-prompt", {
                      mode:
                        permanent || isAlreadySoftDeleted
                          ? "permanently delete"
                          : "soft delete",
                      username: identifier,
                    })}
                  </AlertDescription>
                </Alert>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-2">
              {step === 1 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                  >
                    {t("button.cancel")}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={!canProceedToStep2}
                    onClick={() => setStep(2)}
                  >
                    {t("button.continue-to-final-step")}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => setStep(1)}
                  >
                    {t("button.back")}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={countdown > 0 || isPending}
                    onClick={handleDelete}
                  >
                    {countdown > 0
                      ? t("button.wait-seconds", { seconds: countdown })
                      : permanent || isAlreadySoftDeleted
                        ? t("button.confirm-permanent-delete")
                        : t("button.confirm-soft-delete")}
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
