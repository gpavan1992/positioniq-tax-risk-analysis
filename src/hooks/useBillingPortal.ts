import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

/**
 * Opens the Paddle customer portal in a new tab using a robust pattern:
 * - Open a blank tab synchronously inside the click handler (preserves user
 *   gesture so popup blockers don't fire).
 * - Invoke the get-customer-portal edge function.
 * - Navigate the already-open tab to the returned URL.
 * - On failure, close the blank tab and surface a toast.
 */
export const useBillingPortal = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const navigateTopLevel = (url: string) => {
    try {
      if (window.top && window.top !== window.self) {
        window.top.location.assign(url);
        return true;
      }
    } catch {
      // Ignore cross-frame access issues and fall through to standard navigation.
    }
    return false;
  };

  const openPortal = async () => {
    const portalWindow = window.open("about:blank", "_blank");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("get-customer-portal");
      if (error || !data?.url) {
        throw new Error((data as any)?.error || error?.message || "Could not open billing portal");
      }

      if (navigateTopLevel(data.url)) {
        portalWindow?.close();
      } else if (portalWindow && !portalWindow.closed) {
        portalWindow.location.replace(data.url);
        portalWindow.focus();
      } else {
        // Popup was blocked or closed — use a top-level navigation in the current tab.
        window.location.assign(data.url);
      }
    } catch (e: any) {
      portalWindow?.close();
      toast({
        title: "Couldn't open billing portal",
        description: e?.message || "Please try again shortly.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return { openPortal, loading };
};
