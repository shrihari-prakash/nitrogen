import { useState } from "react";
import Editor from "react-simple-code-editor";
import { highlight, languages } from "prismjs/components/prism-core";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-json";
import "prismjs/themes/prism-solarizedlight.min.css";
import { User } from "@/types/user";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Save, Check, Wand2 } from "lucide-react";
import { useUpdateCustomData } from "@/hooks/api/use-user-mutations";

const CustomDataEditor = ({ user }: { user: User }) => {
  const [customData, setCustomData] = useState(
    user.customData ? JSON.stringify(user.customData, null, 4) : `{}`
  );
  const [isFormatting, setIsFormatting] = useState(false);
  const { mutateAsync: updateCustomData, isPending: submitting } =
    useUpdateCustomData();

  const { t } = useTranslation();

  const formatJson = () => {
    try {
      const parsed = JSON.parse(customData);
      setCustomData(JSON.stringify(parsed, null, 4));
      setIsFormatting(true);
      setTimeout(() => setIsFormatting(false), 1000);
    } catch (e) {
      toast.error(t("message.cannot-format-invalid-json"));
    }
  };

  async function onSubmit(formValues: any) {
    console.log(formValues);
    let promise;
    let serialized;
    try {
      serialized = JSON.parse(customData);
    } catch (e) {
      toast.error("Invalid JSON");
      return;
    }
    try {
      promise = updateCustomData({
        target: user._id,
        customData: serialized,
      });
      toast.promise(promise, {
        loading: "Processing changes...",
        success: "Update complete",
        error: (error: any) => {
          console.log(error);
          const data = error.response?.data;
          const errors = data?.additionalInfo?.errors;
          if (errors) {
            return "Invalid JSON";
          }
          return "Update failed!";
        },
      });
      await promise;
    } catch (e) {
      // Error handled by toast
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {t("message.custom-data-description")}
        </p>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={formatJson}
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground shrink-0"
        >
          {isFormatting ? (
            <Check className="w-3.5 h-3.5 mr-1 text-emerald-500" />
          ) : (
            <Wand2 className="w-3.5 h-3.5 mr-1" />
          )}
          {t("button.format")}
        </Button>
      </div>

      <div className="rounded-lg border border-border/70 bg-muted/20 overflow-hidden">
        <Editor
          value={customData}
          onValueChange={(code) => setCustomData(code)}
          highlight={(code) => highlight(code, languages.json)}
          padding={14}
          className="text-xs font-mono min-h-[180px]"
        />
      </div>

      <div className="flex justify-end pt-1">
        <Button
          type="submit"
          onClick={onSubmit}
          disabled={submitting}
          className="w-full sm:w-auto"
        >
          <Save className="h-4 w-4 mr-2" />
          {submitting ? t("button.saving") : t("button.save-custom-data")}
        </Button>
      </div>
    </div>
  );
};

export default CustomDataEditor;
