import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { apiRequest, AUTH_UNAUTHORIZED_EVENT } from '../lib/api.ts';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutFirebase,
} from '../lib/firebase.ts';
import type { AuthSession, PortalType, StaffUser, UserRole } from '../types.ts';

export interface RegisterAccountPayload {
  accountType: 'TEACHER' | 'STAFF';
  fullName: string;
  email: string;
  password: string;
  institutionId?: string;
  department?: string;
  permitNumber?: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  authReady: boolean;
  twoFactorChallenge: { challengeId: string; message: string } | null;
  loginWithCredentials: (login: string, password: string) => Promise<void>;
  loginWithAccessCode: (accessCode: string) => Promise<void>;
  loginDemo: (
    email: string,
    password: string,
    options?: { portalType?: PortalType; permitNumber?: string },
  ) => Promise<'LOGGED_IN' | '2FA_REQUIRED'>;
  registerAccount: (payload: RegisterAccountPayload) => Promise<void>;
  verifyTwoFactor: (code: string) => Promise<void>;
  clearTwoFactor: () => void;
  loginGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<string | null>;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<{
    challengeId: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthReady(true);
        return;
      }
      try {
        const token = await fbUser.getIdToken();
        const isBootstrapAdmin =
          fbUser.email?.toLowerCase() === 'muhammadalimansurov123@gmail.com' &&
          fbUser.emailVerified;

        const userRef = doc(db, 'users', fbUser.uid);
        let profileData: Partial<StaffUser> | null = null;
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            profileData = snap.data() as Partial<StaffUser>;
          } else {
            const newProfile = {
              uid: fbUser.uid,
              fullName: fbUser.displayName || fbUser.email || 'Vakolatli xodim',
              email: fbUser.email || '',
              role: (isBootstrapAdmin ? 'SUPER_ADMIN' : 'OFFICER') as UserRole,
              department: isBootstrapAdmin
                ? 'Axborot xavfsizligi va boshqaruv'
                : 'Tasdiqlash bo‘limi',
              status: isBootstrapAdmin ? 'ACTIVE' : 'PENDING',
              twoFactorEnabled: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, newProfile);
            profileData = {
              ...newProfile,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            } as Partial<StaffUser>;
          }
        } catch (err) {
          // If Firestore rules restrict non-bootstrapped pending accounts, keep graceful fallback
          console.warn('Firestore profile sync notice:', err);
        }

        const staffUser: StaffUser = {
          id: fbUser.uid,
          uid: fbUser.uid,
          fullName: profileData?.fullName || fbUser.displayName || fbUser.email || 'Xodim',
          email: fbUser.email || '',
          role: (isBootstrapAdmin ? 'SUPER_ADMIN' : profileData?.role || 'OFFICER') as UserRole,
          department: profileData?.department || 'Vakolatli muassasa',
          status: (isBootstrapAdmin ? 'ACTIVE' : profileData?.status || 'ACTIVE') as StaffUser['status'],
          twoFactorEnabled: Boolean(profileData?.twoFactorEnabled),
          avatarUrl: fbUser.photoURL || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        setSession({
          mode: 'FIREBASE',
          token,
          user: staffUser,
          expiresAt: new Date(Date.now() + 55 * 60 * 1000).toISOString(),
        });
      } catch (err) {
        console.error('Firebase auth init error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setTwoFactorChallenge(null);
      setSession(null);
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const loginWithCredentials = useCallback(async (login: string, password: string) => {
    const res = await apiRequest<{
      mode: 'DEMO';
      token: string;
      expiresAt: string;
      user: StaffUser;
    }>('/api/auth/officer-login', {
      method: 'POST',
      body: { login, password },
    });
    setTwoFactorChallenge(null);
    setSession({
      mode: 'DEMO',
      token: res.token,
      user: res.user,
      expiresAt: res.expiresAt,
    });
  }, []);

  const loginWithAccessCode = useCallback(async (accessCode: string) => {
    const res = await apiRequest<{
      mode: 'DEMO';
      token: string;
      expiresAt: string;
      user: StaffUser;
    }>('/api/auth/officer-login', {
      method: 'POST',
      body: { accessCode },
    });
    setTwoFactorChallenge(null);
    setSession({
      mode: 'DEMO',
      token: res.token,
      user: res.user,
      expiresAt: res.expiresAt,
    });
  }, []);

  const loginDemo = useCallback(
    async (
      email: string,
      password: string,
      options?: { portalType?: PortalType; permitNumber?: string },
    ) => {
      const res = await apiRequest<
        | { requiresTwoFactor: true; challengeId: string; message: string }
        | { mode: 'DEMO'; token: string; expiresAt: string; user: StaffUser }
      >('/api/auth/demo-login', {
        method: 'POST',
        body: {
          email,
          password,
          portalType: options?.portalType,
          permitNumber: options?.permitNumber,
        },
      });

      if ('requiresTwoFactor' in res && res.requiresTwoFactor) {
        setTwoFactorChallenge({ challengeId: res.challengeId, message: res.message });
        return '2FA_REQUIRED' as const;
      }

      if ('token' in res) {
        setTwoFactorChallenge(null);
        setSession({
          mode: 'DEMO',
          token: res.token,
          user: res.user,
          expiresAt: res.expiresAt,
        });
      }
      return 'LOGGED_IN' as const;
    },
    [],
  );

  const registerAccount = useCallback(async (payload: RegisterAccountPayload) => {
    const res = await apiRequest<{
      mode: 'DEMO';
      token: string;
      expiresAt: string;
      user: StaffUser;
    }>('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
    setTwoFactorChallenge(null);
    setSession({
      mode: 'DEMO',
      token: res.token,
      user: res.user,
      expiresAt: res.expiresAt,
    });
  }, []);

  const verifyTwoFactor = useCallback(
    async (code: string) => {
      if (!twoFactorChallenge) {
        throw new Error('Faol 2FA so‘rovi topilmadi.');
      }
      const res = await apiRequest<{
        mode: 'DEMO';
        token: string;
        expiresAt: string;
        user: StaffUser;
      }>('/api/auth/verify-2fa', {
        method: 'POST',
        body: { challengeId: twoFactorChallenge.challengeId, code },
      });
      setTwoFactorChallenge(null);
      setSession({
        mode: 'DEMO',
        token: res.token,
        user: res.user,
        expiresAt: res.expiresAt,
      });
    },
    [twoFactorChallenge],
  );

  const clearTwoFactor = useCallback(() => {
    setTwoFactorChallenge(null);
  }, []);

  const loginGoogle = useCallback(async () => {
    const cred = await signInWithGooglePopup();
    if (!cred.user) {
      throw new Error('Google orqali kirish yakunlanmadi.');
    }
    const token = await cred.user.getIdToken();
    const isBootstrapAdmin =
      cred.user.email?.toLowerCase() === 'muhammadalimansurov123@gmail.com' &&
      cred.user.emailVerified;

    const userPath = `users/${cred.user.uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', cred.user.uid));
      if (!snap.exists()) {
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          fullName: cred.user.displayName || cred.user.email || 'Xodim',
          email: cred.user.email || '',
          role: isBootstrapAdmin ? 'SUPER_ADMIN' : 'OFFICER',
          department: isBootstrapAdmin ? 'Axborot xavfsizligi va boshqaruv' : 'Tasdiqlash bo‘limi',
          status: isBootstrapAdmin ? 'ACTIVE' : 'PENDING',
          twoFactorEnabled: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }

    setSession((prev) => ({
      mode: 'FIREBASE',
      token,
      user: prev?.user ?? {
        id: cred.user.uid,
        uid: cred.user.uid,
        fullName: cred.user.displayName || cred.user.email || 'Xodim',
        email: cred.user.email || '',
        role: isBootstrapAdmin ? 'SUPER_ADMIN' : 'OFFICER',
        department: 'Vakolatli muassasa',
        status: 'ACTIVE',
        twoFactorEnabled: false,
        avatarUrl: cred.user.photoURL || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      expiresAt: new Date(Date.now() + 55 * 60 * 1000).toISOString(),
    }));
  }, []);

  const logout = useCallback(async () => {
    if (session?.mode === 'DEMO' && session.token) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST', token: session.token });
      } catch {
        // Ignore network errors on logout
      }
    }
    if (auth.currentUser) {
      await signOutFirebase();
    }
    setTwoFactorChallenge(null);
    setSession(null);
  }, [session]);

  const refreshToken = useCallback(async (): Promise<string | null> => {
    if (!session) return null;
    if (session.mode === 'FIREBASE' && auth.currentUser) {
      const fresh = await auth.currentUser.getIdToken();
      setSession((prev) => (prev ? { ...prev, token: fresh } : prev));
      return fresh;
    }
    return session.token;
  }, [session]);

  const hasRole = useCallback(
    (roles: UserRole[]) => {
      if (!session) return false;
      return roles.includes(session.user.role);
    },
    [session],
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        authReady,
        twoFactorChallenge,
        loginWithCredentials,
        loginWithAccessCode,
        loginDemo,
        registerAccount,
        verifyTwoFactor,
        clearTwoFactor,
        loginGoogle,
        logout,
        refreshToken,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
