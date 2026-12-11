import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import PasskeysList from "./passkeys-list";
import { User } from "@/types/user";
import { useTranslation } from "react-i18next";
import { Fingerprint } from "lucide-react";

export function PasskeysDialog({ user }: { user: User }) {
  const { t } = useTranslation();
  const handleLabel = user.username || user.name || "user";

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="whitespace-nowrap">
          <Fingerprint className="h-4 w-4 mr-2" />
          {t("message.manage-passkeys")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden flex flex-col max-h-[85vh]">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 shrink-0 text-left pr-12">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
            <Fingerprint className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>{t("heading.manage-passkeys")}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t("message.manage-passkeys-desc")} ·{" "}
            <span className="font-mono text-foreground/80">@{handleLabel}</span>
          </DialogDescription>
        </DialogHeader>
        <PasskeysList user={user} />
      </DialogContent>
    </Dialog>
  );
}
