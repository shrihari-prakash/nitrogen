import { useContext, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { XCircle } from "lucide-react";
import { useLocation } from "wouter";
import Loader from "@/components/ui/loader";
import AdminSwitches from "./admin-switches";
import BasicInfoEditor from "./basic-info-editor";
import ProfileCard from "./profile-card";
import ScopeSelector from "@/components/ui/scope-selector";
import ScopesContext from "@/context/scopes-context";
import usePermissions from "@/hooks/use-permissions";
import SubscriptionManager from "./subscription-manager";
import CustomDataEditor from "./custom-data-editor";
import CreditsEditor from "./credits-editor";
import DeleteAccountSection from "./delete-account-section";
import { LoginHistoryDialog } from "./login-history-dialog";
import { PasskeysDialog } from "./passkeys-dialog";
import { useTranslation } from "react-i18next";
import { useUser } from "@/hooks/api/use-users";

const EditorSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="px-6 py-5 space-y-4">
    <h4 className="text-sm font-semibold text-foreground tracking-tight">
      {title}
    </h4>
    <div>{children}</div>
  </section>
);

const UserEditor = function ({ params }: { params: { id: string } }) {
  const [, setLocation] = useLocation();
  const { data: user, isError: loadError } = useUser(params.id);
  const setUser = () => {};

  const { isPermissionAllowed } = usePermissions();
  const { t } = useTranslation();
  const { scopes, refreshScopes } = useContext(ScopesContext);

  const isUserSuperAdmin = () => {
    if (!user) {
      return false;
    }
    return user.role === "super_admin";
  };

  useEffect(() => {
    if (!scopes) refreshScopes();
  }, [scopes, refreshScopes]);

  const onOpenChange = (state: boolean) => {
    if (!state) {
      setLocation("/users");
    }
  };

  if (!isPermissionAllowed("admin:profile:read")) {
    return null;
  }

  const canAuditLogins = isPermissionAllowed("admin:profile:login-history:read");
  const canManagePasskeys = isPermissionAllowed("admin:profile:passkey:read");
  const canManageAccess =
    isPermissionAllowed("admin:profile:access:write") && !isUserSuperAdmin();
  const showSecuritySection =
    Boolean(scopes) && (canAuditLogins || canManagePasskeys || canManageAccess);

  return (
    <Sheet defaultOpen={true} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:!max-w-[560px] p-0 gap-0 flex flex-col overflow-hidden">
        <SheetHeader className="px-6 py-4 border-b border-border/60 shrink-0 text-left pr-12">
          <SheetTitle className="text-base font-semibold tracking-tight">
            {t("heading.edit-user")}
          </SheetTitle>
        </SheetHeader>

        {!user ? (
          loadError ? (
            <div className="flex-1 flex items-center justify-center px-6 text-sm text-muted-foreground">
              <XCircle size={18} className="mr-2 text-destructive" />
              {t("error.load-failed")}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <Loader className="!h-auto" />
            </div>
          )
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/60">
            <ProfileCard user={user} />

            {showSecuritySection && (
              <EditorSection
                title={
                  canAuditLogins || canManagePasskeys
                    ? t("heading.security")
                    : t("heading.permissions")
                }
              >
                <div className="flex flex-wrap gap-2">
                  {canAuditLogins && <LoginHistoryDialog user={user} />}
                  {canManagePasskeys && <PasskeysDialog user={user} />}
                  {canManageAccess && scopes && (
                    <ScopeSelector
                      entity={user}
                      setEntity={setUser}
                      scopes={scopes}
                      type="user"
                      onSelect={(selected: string) => console.log(selected)}
                      role={user.role}
                      warning
                    />
                  )}
                </div>
              </EditorSection>
            )}

            <EditorSection title={t("heading.basic-info")}>
              <BasicInfoEditor user={user} setUser={setUser} />
            </EditorSection>

            <EditorSection title={t("heading.administration")}>
              <AdminSwitches user={user} setUser={setUser} />
            </EditorSection>

            {isPermissionAllowed("admin:profile:subscriptions:write") && (
              <EditorSection title={t("heading.subscription")}>
                <SubscriptionManager user={user} setUser={setUser} />
              </EditorSection>
            )}

            {isPermissionAllowed("admin:profile:credits:write") && (
              <EditorSection title={t("heading.credits")}>
                <CreditsEditor user={user} setUser={setUser} />
              </EditorSection>
            )}

            {isPermissionAllowed("admin:profile:custom-data:write") && (
              <EditorSection title={t("heading.custom-data")}>
                <CustomDataEditor user={user} />
              </EditorSection>
            )}

            {isPermissionAllowed("admin:profile:delete") && (
              <EditorSection title={t("heading.danger-zone")}>
                <DeleteAccountSection user={user} />
              </EditorSection>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default UserEditor;
