import { useState, useEffect } from 'react';
import api from '../api/client';
import { AuthContext } from './AuthContext';

const STAFF_ROLES = ['admin', 'manager', 'rental_staff'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('rentsphere_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  function logout() {
    localStorage.removeItem('rentsphere_token');
    localStorage.removeItem('rentsphere_user');
    setUser(null);
  }

  useEffect(() => {
    const token = localStorage.getItem('rentsphere_token');
    if (token && !user) {
      api.get('/auth/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('rentsphere_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          logout();
        });
    }
  }, [user]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('rentsphere_token', res.data.token);
      localStorage.setItem('rentsphere_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      return res.data.user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', payload);
      return res.data.user;
    } finally {
      setLoading(false);
    }
  };

  const hasRole = (...roles) => Boolean(user && roles.includes(user.role));
  const isStaff = () => hasRole(...STAFF_ROLES);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}
