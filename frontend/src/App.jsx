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
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
