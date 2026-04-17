import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const SaveBanner = () => {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <p className="text-sm font-sans text-foreground/80">
        Create a free account to save this analysis and access it anytime.
      </p>
      <div className="flex gap-2 shrink-0">
        <Button
          size="sm"
          onClick={() => navigate("/auth")}
          className="font-mono text-xs uppercase tracking-[0.15em] bg-primary text-primary-foreground hover:bg-primary/90 rounded-none"
        >
          Save my analysis
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setDismissed(true)}
          className="font-mono text-xs border-border text-muted-foreground hover:text-foreground rounded-none"
        >
          Skip for now
        </Button>
      </div>
    </div>
  );
};

export default SaveBanner;
