import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = 'medislot_token';
const USER_STORAGE_KEY = 'medislot_user';

/**
 * Checks whether a stored JWT has expired using its base64 payload exp claim.
 */
const isTokenExpired = (token) => {
  try {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) return true;
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

const loadStoredSession = () => {
  try {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    const storedUserRaw = localStorage.getItem(USER_STORAGE_KEY);

    if (!storedToken || !storedUserRaw || isTokenExpired(storedToken)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      return { token: null, user: null };
    }

    const parsedUser = JSON.parse(storedUserRaw);
    return { token: storedToken, user: parsedUser };
  } catch {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    return { token: null, user: null };
  }
};

export function AuthProvider({ children }) {
  const initialSession = loadStoredSession();
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(initialSession.user);

  const role = user?.role || null;

  const login = (nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;

