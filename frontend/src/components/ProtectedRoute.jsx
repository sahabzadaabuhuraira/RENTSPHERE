import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-red-50 border border-red-200 text-red-800 p-6 rounded-xl">
        <h2 className="text-lg font-bold">Access Restricted</h2>
        <p className="mt-1 text-sm">
          Your current role (<span className="font-semibold">{user.role}</span>) does not have access to this page.
        </p>
      </div>
    );
  }

  return children;
}
