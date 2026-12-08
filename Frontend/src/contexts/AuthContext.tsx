import { createContext, useContext, useState, type ReactNode } from 'react';
import { api } from '../services/api';
import type { User } from '../types';

interface AuthContextData {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUserState: (updatedUser: User) => void;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = localStorage.getItem('@SalaBrecht:user');
    return storedUser ? JSON.parse(storedUser) : null;
  });

  function saveSession(token: string, userData: User) {
    const normalizedUser: User = {
      ...userData,
      id: userData.id || userData._id || '',
    };
    localStorage.setItem('@SalaBrecht:token', token);
    localStorage.setItem('@SalaBrecht:user', JSON.stringify(normalizedUser));
    setUser(normalizedUser);
  }

  async function login(email: string, password: string) {
    const response = await api.post('/auth/login', { email, password });
    saveSession(response.data.token, response.data.user);
  }

  async function register(name: string, email: string, password: string) {
    const response = await api.post('/auth/register', { name, email, password });
    saveSession(response.data.token, response.data.user);
  }

  function logout() {
    localStorage.removeItem('@SalaBrecht:token');
    localStorage.removeItem('@SalaBrecht:user');
    setUser(null);
  }

  function updateUserState(updatedUser: User) {
    const normalizedUser: User = {
      ...updatedUser,
      id: updatedUser.id || updatedUser._id || '',
    };
    localStorage.setItem('@SalaBrecht:user', JSON.stringify(normalizedUser));
    setUser(normalizedUser);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}