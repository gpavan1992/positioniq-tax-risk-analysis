import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import { UpgradeModalProvider } from "@/contexts/UpgradeModalContext";
import { UpgradeModal } from "@/components/UpgradeModal";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import TrialEndingBanner from "@/components/TrialEndingBanner";
import Index from "./pages/Index.tsx";
import Results from "./pages/Results.tsx";
import History from "./pages/History.tsx";
import HistoryDetail from "./pages/HistoryDetail.tsx";
import Compare from "./pages/Compare.tsx";
import Auth from "./pages/Auth.tsx";
import ResetPassword from "./pages/ResetPassword.tsx";
import CheckoutSuccess from "./pages/CheckoutSuccess.tsx";
import Account from "./pages/Account.tsx";
import Pricing from "./pages/Pricing.tsx";
import Terms from "./pages/Terms.tsx";
import RefundPolicy from "./pages/RefundPolicy.tsx";
import Privacy from "./pages/Privacy.tsx";
import AdminIntelligence from "./pages/AdminIntelligence.tsx";
import AdminUsers from "./pages/AdminUsers.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SubscriptionProvider>
            <UpgradeModalProvider>
              <PaymentTestModeBanner />
              <TrialEndingBanner />
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/results" element={<Results />} />
                <Route path="/history" element={<History />} />
                <Route path="/history/:id" element={<HistoryDetail />} />
                <Route path="/compare" element={<Compare />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/checkout/success" element={<CheckoutSuccess />} />
                <Route path="/account" element={<Account />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/refund-policy" element={<RefundPolicy />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/admin/intelligence" element={<AdminIntelligence />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              <UpgradeModal />
            </UpgradeModalProvider>
          </SubscriptionProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
