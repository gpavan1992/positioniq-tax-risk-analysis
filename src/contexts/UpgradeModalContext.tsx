import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface UpgradeModalCtx {
  open: boolean;
  reason: string | null;
  show: (reason?: string) => void;
  hide: () => void;
}

const Ctx = createContext<UpgradeModalCtx | undefined>(undefined);

export const UpgradeModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | null>(null);

  const show = useCallback((r?: string) => {
    setReason(r ?? null);
    setOpen(true);
  }, []);
  const hide = useCallback(() => setOpen(false), []);

  return (
    <Ctx.Provider value={{ open, reason, show, hide }}>{children}</Ctx.Provider>
  );
};

export const useUpgradeModal = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useUpgradeModal must be inside UpgradeModalProvider");
  return ctx;
};
