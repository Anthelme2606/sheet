import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, Save, X } from "lucide-react";
import { useUnsavedChanges } from "@/contexts/UnsavedChangesContext";

export function SaveBar() {
  const { isDirty, saving, triggerSave, setDirty } = useUnsavedChanges();

  if (!isDirty) return null;

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-4 z-50 mx-auto w-full max-w-lg px-4",
      )}
    >
      <div className="rounded-lg border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-lg p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Save className="h-4 w-4 text-primary" />
          <span>Modifications non sauvegardées</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setDirty(false)} disabled={saving}>
            <X className="mr-1 h-4 w-4" />
            Annuler
          </Button>
          <Button size="sm" onClick={triggerSave} disabled={saving}>
            {saving ? (
              <>
                <svg className="mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                </svg>
                Sauvegarde…
              </>
            ) : (
              <>
                <Check className="mr-1 h-4 w-4" />
                Sauvegarder
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
