import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import usePermissions from "@/hooks/use-permissions";
import { Role } from "@/types/role";
import { camelCaseToWords } from "@/utils/string";
import { PlusCircle, Pencil } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useCreateRole, useUpdateRole } from "@/hooks/api/use-role-mutations";
import ScopesContext from "@/context/scopes-context";
import RolesContext from "@/context/roles-context";
import ScopeSelector from "@/components/ui/scope-selector";

export default function RoleEditor({
  onCreate,
  role,
  onUpdate,
}: {
  onCreate?: (role: Role) => void;
  onUpdate?: (role: Role) => void;
  role?: Role;
}) {
  const [open, setOpen] = useState(false);

  const { isPermissionAllowed } = usePermissions();
  const { scopes, refreshScopes } = useContext(ScopesContext);
  const { refreshRoles } = useContext(RolesContext);

  useEffect(() => {
    if (!scopes) refreshScopes();
  }, [scopes, refreshScopes]);

  const { t } = useTranslation();

  const formDefaults = role || {
    id: undefined,
    displayName: undefined,
    description: undefined,
    ranking: 0,
  };

  const form = useForm({
    defaultValues: formDefaults,
  });

  const { mutateAsync: createRole, isPending: isCreating } = useCreateRole();
  const { mutateAsync: updateRole, isPending: isUpdating } = useUpdateRole();
  const isSubmitting = isCreating || isUpdating;

  async function create(formValues: any) {
    const promise = createRole(formValues);
    toast.promise(promise, {
      loading: "Processing creation...",
      success: "Role created",
      error: (error: any) => {
        console.log(error);
        const data = error.response?.data;
        const errors = data?.additionalInfo?.errors;
        if (errors) {
          return "Invalid " + camelCaseToWords(errors[0].path);
        }
        return "Creation failed!";
      },
    });
    return await promise;
  }

  async function update(formValues: any) {
    if (!role) {
      return;
    }
    formValues.target = role.id;
    delete formValues._id;
    delete formValues.scope;
    delete formValues.__v;
    for (const field in formValues) {
      if (!formValues[field]) {
        delete formValues[field];
      }
    }
    const promise = updateRole({
      target: role._id,
      ...formValues,
    });
    toast.promise(promise, {
      loading: "Processing changes...",
      success: "Update complete",
      error: (error: any) => {
        console.log(error);
        const data = error.response?.data;
        const errors = data?.additionalInfo?.errors;
        if (errors) {
          return `Invalid ${camelCaseToWords(errors[0].param)}`;
        }
        return "Update failed!";
      },
    });
    await promise;
    if (onUpdate) {
      onUpdate(formValues);
    }
  }

  async function onSubmit(formValues: any) {
    try {
      if (!role) {
        const result = await create(formValues);
        const createdRole = result?.role || result?.data?.role || result;
        if (onCreate && createdRole) {
          onCreate(createdRole);
        }
      } else {
        await update(formValues);
      }
      setOpen(false);

      if (!role) {
        form.reset();
      }
    } catch (error) {
      console.error("Error submitting role form:", error);
    }
  }

  if (!isPermissionAllowed("admin:roles:write")) {
    return null;
  }

  const showPermissions =
    Boolean(role) &&
    Boolean(scopes) &&
    isPermissionAllowed("admin:profile:access:write") &&
    role?.id !== "super_admin";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {role ? (
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-xl border-border/70 hover:bg-accent transition-colors"
            title={t("action.edit-role")}
          >
            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        ) : (
          <Button
            variant="default"
            className="gap-1.5 h-9 px-3 shrink-0"
            data-t="create-role-button"
          >
            <PlusCircle className="h-4 w-4" />
            <span>{t("button.create-role")}</span>
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className="w-full sm:!max-w-[500px] p-0 gap-0 flex flex-col overflow-hidden">
        <SheetHeader className="px-6 py-4 border-b border-border/60 shrink-0 text-left pr-12 space-y-1">
          <SheetTitle className="text-base font-semibold tracking-tight">
            {role ? t("heading.update-role") : t("heading.create-role")}
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            {role
              ? "Modify role settings and ranking."
              : "Create a new role definition."}
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 min-h-0 flex flex-col"
          >
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/60">
              {showPermissions && role && scopes && (
                <section className="px-6 py-5 space-y-3">
                  <h4 className="text-sm font-semibold text-foreground tracking-tight">
                    {t("heading.permissions")}
                  </h4>
                  <div>
                    <ScopeSelector
                      entity={role}
                      setEntity={() => {
                        refreshRoles();
                        if (onUpdate) onUpdate(role);
                      }}
                      scopes={scopes}
                      type="role"
                      warning
                    />
                  </div>
                </section>
              )}

              <section className="px-6 py-5 space-y-4">
                <FormField
                  control={form.control}
                  name="id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        {t("label.role-id")}
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          autoCapitalize="none"
                          minLength={1}
                          disabled={!!role}
                          className="font-mono text-xs"
                        />
                      </FormControl>
                      <FormDescription className="text-[11px]">
                        {t("message.username-help")}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-3">
                  <FormField
                    control={form.control}
                    name="displayName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          {t("label.display-name")}
                        </FormLabel>
                        <FormControl>
                          <Input {...field} minLength={1} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="ranking"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          {t("label.rank")}
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            className="tabular-nums"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        {t("label.description")}
                      </FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>
            </div>

            <SheetFooter className="px-6 py-3.5 border-t border-border/60 shrink-0 flex flex-row items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                {t("button.cancel")}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {role ? t("button.save-changes") : t("button.create")}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
