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

  const openPortal = async () => {
    // Open a blank tab synchronously to preserve the user gesture (avoids popup blockers).
    const portalWindow = window.open("about:blank", "_blank");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("get-customer-portal");
      if (error || !data?.url) {
        throw new Error((data as any)?.error || error?.message || "Could not open billing portal");
      }

      if (portalWindow && !portalWindow.closed) {
        portalWindow.location.href = data.url;
        portalWindow.focus();
      } else {
        // Popup was blocked or closed — fall back to navigating the current tab.
        window.location.href = data.url;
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
