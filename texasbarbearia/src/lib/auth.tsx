// Contexto de autenticação: login Google + papel admin
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, firebaseReady } from './firebase';

type Role = 'admin' | 'cliente' | null;

interface AuthState {
  user: User | null;
  role: Role;
  loading: boolean;
  demo: boolean; // true = Firebase não configurado
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [loading, setLoading] = useState(firebaseReady);

  useEffect(() => {
    if (!firebaseReady || !auth) {
      setLoading(false);
      return;
    }

    // Resultado de redirect (iOS Safari bloqueia popup)
    getRedirectResult(auth).catch(() => {});

    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      // Papel: custom claim (configurado no console) ou e-mail do dono
      if (u) {
        const claims = (await u.getIdTokenResult()).claims;
        const claimRole = claims['role'] as string | undefined;
        setRole(claimRole === 'admin' ? 'admin' : 'cliente');
      } else {
        setRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const signInGoogle = async () => {
    if (!auth || !googleProvider) return;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      // popup bloqueado (iOS) → redirect
      await signInWithRedirect(auth, googleProvider);
    }
  };

  const logout = async () => {
    if (auth) await signOut(auth);
  };

  return (
    <AuthCtx.Provider
      value={{
        user,
        role,
        loading,
        demo: !firebaseReady,
        signInGoogle,
        logout,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}
