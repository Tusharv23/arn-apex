import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner, toast } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { MainLayout } from "@/layout";
import { routes } from "@/config/routes";
import ScrollToTop from "@/components/ScrollToTop";
import { useEffect } from "react";
import { wsManager } from "@/lib/websocket";
import { CheckCircle, XCircle } from "lucide-react";

const queryClient = new QueryClient();

const TransactionNotifier = () => {
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = wsManager.subscribe('TRANSACTION_UPDATE', (data) => {
      if (!location.pathname.includes('/transactions')) {
        const isSuccess = data.status === 'completed';
        toast(
          isSuccess ? 'Transaction Confirmed' : 'Transaction Failed',
          {
            description: `Transaction ${data.transactionId.substring(0, 8)}... ${isSuccess ? 'completed successfully' : 'failed'}`,
            icon: isSuccess ? <CheckCircle className="h-5 w-5 text-green-500" /> : <XCircle className="h-5 w-5 text-red-500" />,
            duration: 5000,
          }
        );
      }
    });
    return unsubscribe;
  }, [location]);

  return null;
};

const App = () => {
  useEffect(() => {
    wsManager.connect().catch(console.error);
    return () => wsManager.disconnect();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <TransactionNotifier />
          <ScrollToTop />
          <Routes>
            <Route element={<MainLayout />}>
              {routes.map((r) => (
                <Route key={r.path} path={r.path} element={r.element} />
              ))}
            </Route>
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
