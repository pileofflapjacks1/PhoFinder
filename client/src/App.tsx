import { useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import RestaurantDetails from "@/pages/restaurant-details";
import AddReview from "@/pages/add-review";
import AuthPage from "@/pages/auth-page";
import AdminDashboard from "@/pages/admin-dashboard";
import TermsPage from "@/pages/terms";
import PrivacyPage from "@/pages/privacy";
import SupportPage from "@/pages/support";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";

// Start each page at the top, as a browser does for normal page loads.
function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home}/>
      <Route path="/restaurants/:id" component={RestaurantDetails}/>
      <ProtectedRoute path="/restaurants/:id/review" component={AddReview}/>
      <Route path="/auth" component={AuthPage}/>
      <Route path="/terms" component={TermsPage}/>
      <Route path="/privacy" component={PrivacyPage}/>
      <Route path="/support" component={SupportPage}/>
      <ProtectedRoute path="/admin" component={AdminDashboard}/>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <div className="font-body bg-neutral-light text-neutral-dark min-h-screen">
            <ScrollToTop />
            <Header />
            <Router />
            <Footer />
          </div>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
