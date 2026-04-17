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
    const portalWindow = window.open("about:blank", "_blank");
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("get-customer-portal");
      if (error || !data?.url) {
        throw new Error(data?.error || error?.message || "Could not open billing portal");
      }

      if (!portalWindow) {
        throw new Error("Please allow pop-ups to open the billing portal.");
      }

      portalWindow.location.href = data.url;
      portalWindow.focus();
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
