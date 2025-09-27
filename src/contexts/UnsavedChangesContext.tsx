import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type SaveHandler = () => Promise<void> | void;

type UnsavedChangesContextType = {
  isDirty: boolean;
  saving: boolean;
  setDirty: (dirty?: boolean) => void;
  registerSaveHandler: (handler: SaveHandler | null) => void;
  triggerSave: () => Promise<void>;
};

const UnsavedChangesContext = createContext<UnsavedChangesContextType | undefined>(undefined);

export const UnsavedChangesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveHandlerRef = useRef<SaveHandler | null>(null);

  const setDirty = useCallback((dirty: boolean = true) => {
    setIsDirty(dirty);
  }, []);

  const registerSaveHandler = useCallback((handler: SaveHandler | null) => {
    saveHandlerRef.current = handler;
  }, []);

  const triggerSave = useCallback(async () => {
    if (!saveHandlerRef.current) return;
    setSaving(true);
    try {
      await Promise.resolve(saveHandlerRef.current());
      setIsDirty(false);
    } finally {
      setSaving(false);
    }
  }, []);

  // Warn before unload if unsaved changes exist
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload as any);
  }, [isDirty]);

  const value = useMemo(() => ({ isDirty, saving, setDirty, registerSaveHandler, triggerSave }), [isDirty, saving, setDirty, registerSaveHandler, triggerSave]);

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
    </UnsavedChangesContext.Provider>
  );
};

export function useUnsavedChanges() {
  const ctx = useContext(UnsavedChangesContext);
  if (!ctx) throw new Error("useUnsavedChanges must be used within UnsavedChangesProvider");
  return ctx;
}
