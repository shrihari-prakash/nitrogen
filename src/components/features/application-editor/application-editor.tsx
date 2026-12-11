import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tag, TagInput } from "@/components/ui/tag-input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Switch } from "@/components/ui/switch";
import RolesContext from "@/context/roles-context";
import usePermissions from "@/hooks/use-permissions";
import { Application } from "@/types/application";
import { camelCaseToWords } from "@/utils/string";
import { useContext, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Copy, Pencil, PlusCircle } from "lucide-react";
import { toast } from "sonner";
import { v4 as uuid } from "uuid";
import {
  useCreateApplication,
  useUpdateApplication,
} from "@/hooks/api/use-application-mutations";
import ScopesContext from "@/context/scopes-context";
import ScopeSelector from "@/components/ui/scope-selector";

export default function ApplicationEditor({
  onCreate,
  application,
  onUpdate,
}: {
  onCreate?: any;
  onUpdate?: any;
  application?: Application;
}) {
  const [open, setOpen] = useState(false);
  const [selectedGrants, setSelectedGrants] = useState<any[]>([]);
  const [redirectUris, setRedirectUris] = useState<Tag[]>([]);
  const [showSecret, setShowSecret] = useState(false);

  const { t } = useTranslation();
  const { scopes, refreshScopes } = useContext(ScopesContext);

  useEffect(() => {
    if (!scopes) refreshScopes();
  }, [scopes, refreshScopes]);

  const grants = [
    {
      label: t("message.grant-type.authorization-code"),
      value: "authorization_code",
    },
    { label: t("message.grant-type.refresh-token"), value: "refresh_token" },
    {
      label: t("message.grant-type.client-credentials"),
      value: "client_credentials",
    },
  ];

  const onGrantSelect = (g: any) => {
    setSelectedGrants(g);
  };

  const { roles, refreshRoles } = useContext(RolesContext);

  useEffect(() => {
    if (!roles) refreshRoles();
  }, [roles, refreshRoles]);

  const { isPermissionAllowed } = usePermissions();

  const formDefaults = application
    ? {
        id: application.id || "",
        displayName: application.displayName || "",
        isPublic: application.isPublic ?? false,
        secret: application.secret || "",
        role: application.role || "external_client",
        redirectUris: application.redirectUris || [],
      }
    : {
        id: "",
        displayName: "",
        isPublic: false,
        secret: "",
        role: "external_client" as "internal_client" | "external_client",
        redirectUris: [] as string[],
      };

  const form = useForm({
    defaultValues: formDefaults,
  });

  const isPublic = form.watch("isPublic");

  useEffect(() => {
    if (isPublic) {
      setSelectedGrants((prev) =>
        prev.filter((g) => g !== "client_credentials")
      );
    }
  }, [isPublic]);

  useEffect(() => {
    if (open) {
      if (application) {
        const uris = (application.redirectUris || []).map((uri) => ({
          id: uuid(),
          text: uri,
        }));
        setRedirectUris(uris);
        const activeGrants = application.isPublic
          ? (application.grants || []).filter(
              (g) => g !== "client_credentials"
            )
          : application.grants || [];
        setSelectedGrants(activeGrants);
        form.reset({
          id: application.id || "",
          displayName: application.displayName || "",
          isPublic: application.isPublic ?? false,
          secret: application.secret || "",
          role: application.role || "external_client",
          redirectUris: application.redirectUris || [],
        });
      } else {
        setRedirectUris([]);
        setSelectedGrants([]);
        form.reset({
          id: "",
          displayName: "",
          isPublic: false,
          secret: "",
          role: "external_client",
          redirectUris: [],
        });
      }
      setShowSecret(false);
    }
  }, [open, application, form]);

  const { mutateAsync: createApplication, isPending: isCreating } =
    useCreateApplication();
  const { mutateAsync: updateApplication, isPending: isUpdating } =
    useUpdateApplication();
  const isSubmitting = isCreating || isUpdating;

  async function create(formValues: any) {
    const promise = createApplication(formValues);
    toast.promise(promise, {
      loading: "Processing creation...",
      success: "Application created",
      error: (error: any) => {
        console.log(error);
        const data = error.response?.data;
        const errors = data?.additionalInfo?.errors;
        if (errors) {
          return "Invalid " + camelCaseToWords(errors[0].param);
        }
        return "Creation failed!";
      },
    });
    return await promise;
  }

  async function update(formValues: any) {
    if (!application) {
      return;
    }
    if (!formValues.grants.length) {
      formValues.grants = application.grants;
    }
    delete formValues._id;
    delete formValues.scope;
    delete formValues.__v;
    for (const field in formValues) {
      if (!formValues[field]) {
        delete formValues[field];
      }
    }
    const promise = updateApplication({
      target: application._id,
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
      formValues = {
        ...formValues,
        redirectUris: redirectUris.map((uri) => uri.text),
        grants: selectedGrants,
      };
      if (!Array.isArray(formValues.redirectUris)) {
        formValues.redirectUris = formValues.redirectUris.split(",");
      }
      if (!application) {
        const result = await create(formValues);
        const createdClient = result?.client || result?.data?.client || result;
        if (onCreate && createdClient) {
          onCreate(createdClient);
        }
      } else {
        await update(formValues);
      }
      setOpen(false);

      if (!application) {
        form.reset();
      }
    } catch (error) {
      console.error("Error submitting application form:", error);
    }
  }

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setShowSecret(false);
    }
  };

  const showPermissions =
    Boolean(application) &&
    Boolean(scopes) &&
    isPermissionAllowed("admin:profile:access:write");

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        {application ? (
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 rounded-xl border-border/70 hover:bg-accent transition-colors"
            title={t("action.edit-application")}
          >
            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        ) : (
          <Button
            variant="default"
            className="gap-1.5 h-9 px-3 shrink-0"
            data-t="create-application-button"
          >
            <PlusCircle className="h-4 w-4" />
            <span>{t("heading.create-application")}</span>
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className="w-full sm:!max-w-[520px] p-0 gap-0 flex flex-col overflow-hidden">
        <SheetHeader className="px-6 py-4 border-b border-border/60 shrink-0 text-left pr-12">
          <SheetTitle className="text-base font-semibold tracking-tight">
            {application
              ? t("heading.update-application")
              : t("heading.create-application")}
          </SheetTitle>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 min-h-0 flex flex-col"
          >
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/60">
              {showPermissions && application && scopes && (
                <section className="px-6 py-5 space-y-3">
                  <h4 className="text-sm font-semibold text-foreground tracking-tight">
                    {t("heading.permissions")}
                  </h4>
                  <div>
                    <ScopeSelector
                      entity={application}
                      setEntity={() => {
                        if (onUpdate) onUpdate(application);
                      }}
                      scopes={scopes}
                      type="client"
                      role={application.role}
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
                        {t("label.application-id")}
                      </FormLabel>
                      <div className="flex items-center gap-1.5">
                        <FormControl>
                          <Input
                            {...field}
                            value={field.value ?? ""}
                            autoCapitalize="none"
                            minLength={8}
                            disabled={!!application}
                            className="font-mono text-xs"
                          />
                        </FormControl>
                        {field.value && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="shrink-0 text-muted-foreground hover:text-foreground"
                            title={t("action.copy-application-id")}
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(field.value);
                                toast(t("message.copied-application-id"));
                              } catch (err) {
                                toast(t("message.copy-failed"));
                              }
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <FormDescription className="text-[11px]">
                        {t("message.username-help")}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="displayName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          {t("label.display-name")}
                        </FormLabel>
                        <FormControl>
                          <Input {...field} minLength={8} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          {t("label.role")}
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent defaultValue="external_client">
                            <SelectItem
                              value="internal_client"
                              disabled={
                                !isPermissionAllowed(
                                  "admin:system:internal-client:write"
                                )
                              }
                            >
                              Internal Client
                            </SelectItem>
                            <SelectItem
                              value="external_client"
                              disabled={
                                !isPermissionAllowed(
                                  "admin:system:external-client:write"
                                )
                              }
                            >
                              External Client
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>

              <section className="px-6 py-5 space-y-4">
                <FormField
                  control={form.control}
                  name="isPublic"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between gap-4 space-y-0">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm font-medium">
                          {t("label.public-client")}
                        </FormLabel>
                        <FormDescription className="text-xs">
                          {t("message.public-client-help")}
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {!isPublic && (
                  <FormField
                    control={form.control}
                    name="secret"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          {t("label.application-secret")}
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              {...field}
                              value={field.value ?? ""}
                              type={showSecret ? "text" : "password"}
                              className="pr-10 font-mono text-xs"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground hover:text-foreground"
                              onClick={() => setShowSecret((prev) => !prev)}
                              aria-label={
                                showSecret ? "Hide secret" : "Show secret"
                              }
                            >
                              {showSecret ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormItem>
                  <FormLabel className="text-xs">{t("label.grants")}</FormLabel>
                  <ToggleGroup
                    size="sm"
                    className="justify-start flex-wrap gap-1.5"
                    type="multiple"
                    value={selectedGrants}
                    onValueChange={onGrantSelect}
                    variant="outline"
                  >
                    {grants.map((grant) => (
                      <ToggleGroupItem
                        value={grant.value}
                        aria-label={grant.label}
                        className="text-xs"
                        key={grant.value}
                        disabled={
                          isPublic && grant.value === "client_credentials"
                        }
                      >
                        {grant.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </FormItem>

                <FormField
                  control={form.control}
                  name="redirectUris"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-xs">
                        {t("label.redirect-uris")}
                      </FormLabel>
                      <FormControl>
                        <TagInput
                          placeholder="Type a URL and press enter"
                          tags={redirectUris}
                          textCase="lowercase"
                          className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
                          setTags={(newTags) => setRedirectUris(newTags)}
                        />
                      </FormControl>
                      <FormDescription className="text-[11px]">
                        {t("message.redirect-uri-help")}
                      </FormDescription>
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
                {application ? t("button.save-changes") : t("button.create")}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
