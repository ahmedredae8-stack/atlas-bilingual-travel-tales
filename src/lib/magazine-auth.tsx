import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { AuthError, User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

import { supabase } from "@/integrations/supabase/client";

interface MagazineAuthValue {
  user: User | null;
  token: string | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null; data?: any }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: AuthError | null; data?: any }>;
  signOut: () => Promise<void>;
}

const MagazineAuthContext = createContext<MagazineAuthValue | null>(null);

export function MagazineAuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    // الاستماع لتغييرات المصادقة
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setToken(session?.access_token ?? null);
      setReady(true);
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        void router.invalidate();
        void queryClient.invalidateQueries();
      } else if (event === "SIGNED_OUT") {
        void router.invalidate();
      }
    });

    // استعادة الجلسة الحالية إن وجدت
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setToken(session?.access_token ?? null);
      setReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);

  const signIn = async (email: string, password: string) => {
    const res = await supabase.auth.signInWithPassword({ email, password });
    if (!res.error && res.data?.user) {
      setUser(res.data.user);
      setToken(res.data.session?.access_token ?? null);
    }
    return { error: res.error, data: res.data };
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const res = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: fullName ? { full_name: fullName } : {},
      },
    });
    if (!res.error && res.data?.user && res.data.session) {
      setUser(res.data.user);
      setToken(res.data.session.access_token);
    }
    return { error: res.error, data: res.data };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setToken(null);
  };

  const value = useMemo(
    () => ({ user, token, ready, signIn, signUp, signOut }),
    [user, token, ready],
  );

  return <MagazineAuthContext.Provider value={value}>{children}</MagazineAuthContext.Provider>;
}

export function useMagazineAuth(): MagazineAuthValue {
  const value = useContext(MagazineAuthContext);
  if (!value) throw new Error("useMagazineAuth must be used inside MagazineAuthProvider");
  return value;
}
