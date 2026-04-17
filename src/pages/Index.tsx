import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { sampleScenarios, type TaxFormData } from "@/data/sampleScenarios";
import { AppHeader, AppFooter } from "@/components/AppShell";
import DocumentUpload from "@/components/DocumentUpload";
import JurisdictionIntelligence, { IntelligenceToggle } from "@/components/JurisdictionIntelligence";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { useUpgradeModal } from "@/contexts/UpgradeModalContext";

const MIN_POSITION_LENGTH = 50;

const jurisdictions = ["US", "UK", "EU", "Multi-jurisdiction"];
const clientTypes = ["Corporate", "Individual", "Partnership"];

const Index = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isPro } = useSubscription();
  const { show: showUpgrade } = useUpgradeModal();
  const [form, setForm] = useState<TaxFormData>({
    jurisdiction: "",
    clientType: "",
    taxYear: "",
    taxPosition: "",
    additionalContext: "",
  });
  const [inputMode, setInputMode] = useState<"describe" | "upload">("describe");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [intelOpen, setIntelOpen] = useState(false);

  // Require login to use the app
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth", { replace: true });
    }
  }, [user, authLoading, navigate]);

  const isValid =
    inputMode === "describe"
      ? form.taxPosition.trim().length >= MIN_POSITION_LENGTH
      : uploadedFile !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    if (inputMode === "upload" && uploadedFile) {
      setExtracting(true);
      try {
        const fd = new FormData();
        fd.append("file", uploadedFile);
        const { data, error } = await supabase.functions.invoke("extract-document", {
          body: fd,
        });
        if (error || !data?.text) {
          toast.error(error?.message || data?.error || "Failed to extract document text.");
          setExtracting(false);
          return;
        }
        navigate("/results", {
          state: { ...form, taxPosition: data.text },
        });
      } catch (err: any) {
        toast.error(err?.message || "Failed to extract document.");
      } finally {
        setExtracting(false);
      }
      return;
    }

    navigate("/results", { state: form });
  };

  const applyScenario = (scenario: TaxFormData) => {
    setForm({ ...scenario });
    setInputMode("describe");
    setUploadedFile(null);
  };

  if (authLoading || !user) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader maxW="max-w-4xl" />

      <main className="max-w-4xl mx-auto w-full px-6 py-10 sm:py-14 flex-1">
        <div className="mb-8">
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-serif font-semibold text-foreground mb-3 leading-tight">
            Analyse a Tax Position
          </h2>
          <p className="text-muted-foreground text-base font-sans max-w-2xl leading-relaxed">
            Describe a client's tax position. Get the arguments for, the arguments against,
            the likely outcome — and what to do next.
          </p>
        </div>

        <div className="mb-8">
          <p className="text-[10px] text-muted-foreground mb-2.5 font-mono uppercase tracking-[0.25em]">
            Sample Scenarios
          </p>
          <div className="flex flex-wrap gap-2">
            {sampleScenarios.map((scenario) => (
              <button
                key={scenario.label}
                type="button"
                onClick={() => applyScenario(scenario.data)}
                className="group px-3.5 py-2 text-xs font-sans rounded-md bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all duration-150"
              >
                <span className="inline-block w-0 overflow-hidden opacity-0 group-hover:w-4 group-hover:opacity-100 transition-all duration-150">→ </span>
                {scenario.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="jurisdiction" className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                  Jurisdiction
                </Label>
                <IntelligenceToggle
                  open={intelOpen}
                  onClick={() => setIntelOpen((o) => !o)}
                  disabled={!form.jurisdiction}
                />
              </div>
              <Select
                value={form.jurisdiction}
                onValueChange={(v) => setForm((f) => ({ ...f, jurisdiction: v }))}
              >
                <SelectTrigger id="jurisdiction" className="bg-background border-border font-mono text-sm text-foreground focus:ring-0 focus:ring-offset-0 focus:border-primary transition-colors duration-150">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent className="bg-background border-border">
                  {jurisdictions.map((j) => (
                    <SelectItem key={j} value={j} className="font-mono text-sm">{j}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Client Type</Label>
              <div className="flex h-10">
                {clientTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, clientType: type }))}
                    className={`flex-1 text-xs font-mono transition-colors duration-100 border-b-2 ${
                      form.clientType === type
                        ? "text-primary border-b-primary"
                        : "text-muted-foreground border-b-transparent hover:text-foreground"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="taxYear" className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                Tax Year
              </Label>
              <Input
                id="taxYear"
                placeholder="e.g. 2023"
                value={form.taxYear}
                onChange={(e) => setForm((f) => ({ ...f, taxYear: e.target.value }))}
                className="bg-background border-border font-mono text-sm text-foreground placeholder:text-muted-foreground focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-primary focus:outline-none transition-colors duration-150"
              />
            </div>
          </div>

          <JurisdictionIntelligence jurisdiction={form.jurisdiction} open={intelOpen && !!form.jurisdiction} />

          <div className="space-y-1.5">
            <Label className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Tax Position Input
            </Label>
            <div className="flex h-10">
              {(["upload", "describe"] as const).map((mode) => {
                const isLocked = mode === "upload" && !isPro;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      if (isLocked) {
                        showUpgrade("Document upload is a Pro feature");
                        return;
                      }
                      setInputMode(mode);
                    }}
                    className={`flex-1 text-xs font-mono transition-colors duration-100 border-b-2 flex items-center justify-center gap-1.5 ${
                      inputMode === mode && !isLocked
                        ? "text-primary border-b-primary"
                        : "text-muted-foreground border-b-transparent hover:text-foreground"
                    }`}
                  >
                    {mode === "upload" ? "Upload Document" : "Describe Position"}
                    {isLocked && <Lock className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>
          </div>

          {inputMode === "upload" && isPro ? (
            <DocumentUpload file={uploadedFile} onFileChange={setUploadedFile} />
          ) : inputMode === "upload" && !isPro ? (
            <button
              type="button"
              onClick={() => showUpgrade("Document upload is a Pro feature")}
              className="w-full flex flex-col items-center justify-center gap-2 py-10 border-2 border-dashed border-border bg-muted/30 rounded-md cursor-pointer hover:border-primary/40 transition-colors"
            >
              <Lock className="w-6 h-6 text-muted-foreground" />
              <p className="text-sm font-sans text-foreground">
                Pro feature — <span className="text-primary font-medium">upgrade to upload documents</span>
              </p>
              <p className="text-[11px] font-mono text-muted-foreground">
                PDF, Word, or text files · Max 10 MB
              </p>
            </button>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs font-sans text-muted-foreground">
                Include the facts, the basis of the filing, any existing challenge from the tax authority, and the client's argument.
              </p>
              <Textarea
                id="taxPosition"
                rows={7}
                placeholder="Paste or type the tax position details here..."
                value={form.taxPosition}
                onChange={(e) => setForm((f) => ({ ...f, taxPosition: e.target.value }))}
                className="bg-background border-border font-sans text-sm text-foreground placeholder:text-muted-foreground placeholder:font-sans resize-y leading-[1.8] focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-l-[3px] focus:border-l-primary focus:outline-none transition-all duration-150"
              />
              {form.taxPosition.length > 0 && form.taxPosition.trim().length < MIN_POSITION_LENGTH && (
                <p className="text-xs font-mono text-muted-foreground">
                  {MIN_POSITION_LENGTH - form.taxPosition.trim().length} more characters needed
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="additionalContext" className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Additional Context{" "}
              <span className="text-muted-foreground/50 normal-case">(optional)</span>
            </Label>
            <Textarea
              id="additionalContext"
              rows={2}
              placeholder="Supporting details, prior correspondence, relevant precedents..."
              value={form.additionalContext}
              onChange={(e) => setForm((f) => ({ ...f, additionalContext: e.target.value }))}
              className="bg-background border-border font-sans text-sm text-foreground placeholder:text-muted-foreground placeholder:font-sans resize-y focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-l-[3px] focus:border-l-primary focus:outline-none transition-all duration-150"
            />
          </div>

          <div className="space-y-2.5">
            <Button
              type="submit"
              disabled={!isValid || extracting}
              className="w-full h-[52px] text-xs font-sans font-medium uppercase tracking-[0.15em] bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-30 transition-colors duration-150"
            >
              {extracting ? "Extracting document..." : "Run Analysis"}
            </Button>
            <p className="text-[10px] font-mono text-muted-foreground text-center">
              Analysis takes ~30 seconds · Used by advisors across 12 jurisdictions
            </p>
          </div>
        </form>
      </main>

      <AppFooter />
    </div>
  );
};

export default Index;
