import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const AuthGate = () => {
  const navigate = useNavigate();

  return (
    <div className="fixed inset-0 z-50 bg-background flex items-center justify-center px-6">
      <div className="max-w-md text-center space-y-6">
        <h2 className="text-3xl font-serif font-semibold text-foreground">
          You've used your 3 free analyses
        </h2>
        <p className="text-sm font-sans text-muted-foreground leading-relaxed">
          Create a free account to continue running stress tests and save your analysis history.
        </p>
        <Button
          onClick={() => navigate("/auth")}
          className="font-mono text-xs uppercase tracking-[0.15em] bg-primary text-primary-foreground hover:bg-primary/90 rounded-none h-10 px-8"
        >
          Create Free Account
        </Button>
      </div>
    </div>
  );
};

export default AuthGate;
