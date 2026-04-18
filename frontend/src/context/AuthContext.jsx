import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Auto-login or register guest user for demo purposes
    async function initUser() {
      if (token) return setLoading(false);

      try {
        const res = await fetch('http://localhost:4000/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Demo User',
            email: `demo_${Date.now()}@example.com`,
            password: 'password123',
            targetRole: 'Software Engineer',
          }),
        });
        
        const resData = await res.json();
        if (resData.success && resData.data && resData.data.token) {
          setToken(resData.data.token);
          localStorage.setItem('token', resData.data.token);
        }
      } catch (err) {
        console.error('Auto-login failed', err);
      } finally {
        setLoading(false);
      }
    }

    initUser();
  }, [token]);

  return (
    <AuthContext.Provider value={{ token, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
