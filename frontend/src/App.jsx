import 'tailwindcss'
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthProvider';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CatalogPage from './pages/CatalogPage';
import EquipmentDetailPage from './pages/EquipmentDetailPage';
import ManageEquipmentPage from './pages/ManageEquipmentPage';
import HandoverBillingPage from './pages/HandoverBillingPage';
import MaintenanceDashboard from './pages/maintenance/MaintenanceDashboard';
import Maintenance from './pages/maintenance/Maintenance';
import WorkOrders from './pages/maintenance/WorkOrders';
import HistoryCosts from './pages/maintenance/HistoryCosts';
import DynamicPricing from './pages/maintenance/DynamicPricing';
import AuditLogs from './pages/maintenance/AuditLogs';
import EquipmentAvailability from './pages/maintenance/EquipmentAvailability';
import Reservations from './pages/Reservations';
import AnalyticsReports from './pages/AnalyticsReports';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen w-full bg-slate-50 text-black">
          <Navbar />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/manage"
              element={
                <ProtectedRoute allowedRoles={['admin', 'manager', 'rental_staff']}>
                  <ManageEquipmentPage />
                </ProtectedRoute>
              }
            />
            <Route path="/operations" element={<ProtectedRoute><HandoverBillingPage /></ProtectedRoute>} />
            
            <Route path="/maintenance" element={<ProtectedRoute><MaintenanceDashboard /></ProtectedRoute>} />
            <Route path="/maintenance/schedules" element={<ProtectedRoute><Maintenance /></ProtectedRoute>} />
            <Route path="/maintenance/work-orders" element={<ProtectedRoute><WorkOrders /></ProtectedRoute>} />
            <Route path="/maintenance/history-costs" element={<ProtectedRoute><HistoryCosts /></ProtectedRoute>} />
            <Route path="/maintenance/pricing" element={<ProtectedRoute><DynamicPricing /></ProtectedRoute>} />
            <Route path="/maintenance/availability" element={<ProtectedRoute><EquipmentAvailability /></ProtectedRoute>} />
            <Route path="/maintenance/audit-logs" element={<ProtectedRoute><AuditLogs /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><AnalyticsReports /></ProtectedRoute>}/>


            <Route path="/reservations" element={<ProtectedRoute><Reservations /></ProtectedRoute>} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
