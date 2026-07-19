import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Merchant {
  id: string;
  email: string;
  businessName: string;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  merchant: Merchant | null;
  isAuthenticated: boolean;
  setAuth: (token: string, refreshToken: string, merchant: Merchant) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      refreshToken: null,
      merchant: null,
      isAuthenticated: false,
      setAuth: (token, refreshToken, merchant) =>
        set({ token, refreshToken, merchant, isAuthenticated: true }),
      logout: () => set({ token: null, refreshToken: null, merchant: null, isAuthenticated: false }),
    }),
    {
      name: 'gateway-auth-storage',
    },
  ),
);
