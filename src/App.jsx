import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ProtectedRoute from '@/components/ProtectedRoute';

// Auth pages
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

// Layout
import AppLayout from '@/components/layout/AppLayout';

// Pages
import Dashboard from '@/pages/Dashboard';
import PendingActions from '@/pages/PendingActions';
import NewArticle from '@/pages/modules/NewArticle';
import AmendArticle from '@/pages/modules/AmendArticle';
import BlockArticle from '@/pages/modules/BlockArticle';
import MovementPosting from '@/pages/modules/MovementPosting';
import RequestDetail from '@/pages/RequestDetail';
import MasterLog from '@/pages/admin/MasterLog';
import Settings from '@/pages/admin/Settings';
import Analytics from '@/pages/admin/Analytics';
import PriceUpdate from '@/pages/modules/PriceUpdate';
import PromotionCreation from '@/pages/modules/PromotionCreation';
import EcomPriceUpdate from '@/pages/modules/EcomPriceUpdate';
import EcomPromotion from '@/pages/modules/EcomPromotion';
import PriceRequestDetail from '@/pages/PriceRequestDetail';
import PromotionDetail from '@/pages/PromotionDetail';
import CpiAdmin from '@/pages/admin/CpiAdmin';
import EcomPriceRequestDetail from '@/pages/EcomPriceRequestDetail';
import EcomPromotionDetail from '@/pages/EcomPromotionDetail';
import FlowDocument from '@/pages/FlowDocument';
import ValueDocument from '@/pages/ValueDocument';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-muted-foreground">Loading portal...</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected app routes */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pending-actions" element={<PendingActions />} />
          <Route path="/module/new-article" element={<NewArticle />} />
          <Route path="/module/amend-article" element={<AmendArticle />} />
          <Route path="/module/block-article" element={<BlockArticle />} />
          <Route path="/module/movement-posting" element={<MovementPosting />} />
          <Route path="/request/:id" element={<RequestDetail />} />
          <Route path="/module/price-update" element={<PriceUpdate />} />
          <Route path="/module/promotion" element={<PromotionCreation />} />
          <Route path="/module/ecom-price-update" element={<EcomPriceUpdate />} />
          <Route path="/module/ecom-promotion" element={<EcomPromotion />} />
          <Route path="/price-update/:id" element={<PriceRequestDetail />} />
          <Route path="/promotion/:id" element={<PromotionDetail />} />
          <Route path="/ecom-price/:id" element={<EcomPriceRequestDetail />} />
          <Route path="/ecom-promotion/:id" element={<EcomPromotionDetail />} />
          <Route path="/admin/master-log" element={<MasterLog />} />
          <Route path="/admin/settings" element={<Settings />} />
          <Route path="/admin/cpi" element={<CpiAdmin />} />
          <Route path="/admin/analytics" element={<Analytics />} />
          <Route path="/flow-document" element={<FlowDocument />} />
          <Route path="/value-document" element={<ValueDocument />} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App