import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  analysisId?: string | null;
}

const SECTIONS = [
  { value: "risk_assessment", label: "Risk assessment" },
  { value: "arguments_for", label: "Arguments for" },
  { value: "arguments_against", label: "Arguments against" },
  { value: "analogous_cases", label: "Analogous cases" },
  { value: "next_steps", label: "Next steps" },
  { value: "other", label: "Other" },
];

const ProfessionalReviewBanner = ({ analysisId = null }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const reset = () => {
    setSection("");
    setFeedback("");
    setOpen(false);
  };

  const handleSubmit = async () => {
    if (!user || !section || !feedback.trim()) return;
    setSubmitting(true);
    const { error } = await supabase.from("analysis_feedback").insert({
      analysis_id: analysisId,
      user_id: user.id,
      section,
      feedback: feedback.trim(),
    });
    setSubmitting(false);
    if (error) {
      toast({
        title: "Couldn't submit feedback",
        description: error.message,
        variant: "destructive",
      });
      return;
    }
    setConfirmed(true);
    setTimeout(() => {
      setConfirmed(false);
      reset();
    }, 3000);
  };

  return (
    <div className="no-print mt-12 bg-card border border-border border-l-4 border-l-amber-500 p-6">
      <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-600 mb-3">
        Professional Review Required
      </h3>
      <p className="text-sm font-sans text-muted-foreground leading-relaxed">
        This analysis is AI-generated and has not been verified against primary
        legal databases. Case citations should be independently verified before
        reliance. This output does not constitute legal or tax advice. Always
        consult qualified tax counsel before taking action on any tax position.
      </p>

      <div className="mt-4 pt-4 border-t border-border/60">
        {confirmed ? (
          <p className="text-xs font-mono text-sage">
            Thank you — this helps us improve.
          </p>
        ) : !open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-xs font-mono text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
          >
            Flag an issue with this analysis →
          </button>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block mb-1.5">
                Which section?
              </label>
              <Select value={section} onValueChange={setSection}>
                <SelectTrigger className="h-9 text-sm font-sans">
                  <SelectValue placeholder="Select a section" />
                </SelectTrigger>
                <SelectContent>
                  {SECTIONS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block mb-1.5">
                What did we get wrong?
              </label>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Describe the issue briefly..."
                rows={4}
                className="text-sm font-sans resize-none"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={!section || !feedback.trim() || submitting}
                className="font-mono text-xs uppercase tracking-[0.15em] bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {submitting ? "Submitting..." : "Submit"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={reset}
                className="font-mono text-xs text-muted-foreground hover:text-foreground"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfessionalReviewBanner;
