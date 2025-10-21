import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '../lib/supabase';

type User = {
  id: string;
  email: string;
  name?: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateEmail: (newEmail: string) => Promise<void>;
  updateProfileData: (data: { name?: string }) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Vérifier si l'utilisateur est déjà connecté
    const checkUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          // S'assurer que la ligne de profil existe (ne pas bloquer l'UI)
          void ensureProfile(session.user.id, session.user.email || '');
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: (session.user.user_metadata?.full_name as string | undefined) || '',
          });
        }
      } catch (error) {
        console.error('Error checking auth session:', error);
      } finally {
        setLoading(false);
      }
    };

    checkUser();

    // Écouter les changements d'état d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        // Auto-création/normalisation du profil (ne pas bloquer l'UI)
        void ensureProfile(session.user.id, session.user.email || '');
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          name: (session.user.user_metadata?.full_name as string | undefined) || '',
        });
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    // Optionnel: best effort to ensure profile without bloquer l'UI
    const { data: { user } } = await supabase.auth.getUser();
    if (user) void ensureProfile(user.id, user.email || '');
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          ...(fullName ? { full_name: fullName } : {}),
        },
      },
    });
    if (error) throw error;

    const newUser = data.user;
    if (newUser) {
      await ensureProfile(newUser.id, newUser.email || '');
      if (fullName && fullName.trim().length > 0) {
        const { error: updNameErr } = await supabase
          .from('profiles')
          .update({ full_name: fullName.trim(), updated_at: new Date().toISOString() })
          .eq('id', newUser.id);
        if (updNameErr) console.error('Error setting profile full_name after signup:', updNameErr);
      }
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const resetPassword = async (email: string) => {
    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const refreshUser = async () => {
    const { data: { user: fresh } } = await supabase.auth.getUser();
    if (fresh) {
      setUser({
        id: fresh.id,
        email: fresh.email || '',
        name: (fresh.user_metadata?.full_name as string | undefined) || '',
      });
    }
  };

  const updateEmail = async (newEmail: string) => {
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    if (error) throw error;
    await refreshUser();
  };

  const updateProfileData = async (data: { name?: string }) => {
    const { error } = await supabase.auth.updateUser({
      data: {
        ...(data.name !== undefined ? { full_name: data.name } : {}),
      },
    });
    if (error) throw error;
    await refreshUser();
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    updateEmail,
    updateProfileData,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

function generatePublicId(): string {
  // Generates a short, URL-safe id like USR-8F3K2X
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const bytes = new Uint8Array(6);
  (globalThis.crypto || window.crypto).getRandomValues(bytes);
  for (let i = 0; i < bytes.length; i++) {
    s += alphabet[bytes[i] % alphabet.length];
  }
  return `USR-${s}`;
}

// Garantit qu'une ligne existe dans public.profiles pour l'utilisateur donné
// - crée la ligne si absente
// - renseigne public_id si manquant (n'écrase pas si déjà défini)
async function ensureProfile(userId: string, email: string) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, public_id')
      .eq('id', userId)
      .maybeSingle();

    if (error && (error as any).code !== 'PGRST116') {
      console.error('ensureProfile select error:', error);
      return;
    }

    // Helper pour générer et tenter l'écriture d'un public_id unique
    const setPublicId = async () => {
      for (let i = 0; i < 3; i++) {
        const pid = generatePublicId();
        const { error: upd } = await supabase
          .from('profiles')
          .update({ public_id: pid, updated_at: new Date().toISOString() })
          .is('public_id', null)
          .eq('id', userId);
        if (!upd) return true;
        // 23505 = unique_violation
        if ((upd as any).code !== '23505') {
          console.error('ensureProfile setPublicId error:', upd);
          return false;
        }
      }
      return false;
    };

    if (!data) {
      // Créer la ligne puis définir un public_id unique
      const { error: insErr } = await supabase
        .from('profiles')
        .insert({ id: userId, updated_at: new Date().toISOString() });
      if (insErr) {
        console.error('ensureProfile insert error:', insErr);
        return;
      }
      await setPublicId();
      return;
    }

    if (!data.public_id) {
      await setPublicId();
    }
  } catch (e) {
    console.error('ensureProfile unexpected error:', e);
  }
}
