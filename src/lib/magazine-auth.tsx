import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

import { supabase } from "@/integrations/supabase/client";

interface MagazineAuthValue {
  user: User | null;
  ready: boolean;
}

const MagazineAuthContext = createContext<MagazineAuthValue | null>(null);

export function MagazineAuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
      setReady(true);
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      setUser(error ? null : data.user);
      setReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);

  const value = useMemo(() => ({ user, ready }), [user, ready]);

  return <MagazineAuthContext.Provider value={value}>{children}</MagazineAuthContext.Provider>;
}

export function useMagazineAuth(): MagazineAuthValue {
  const value = useContext(MagazineAuthContext);
  if (!value) throw new Error("useMagazineAuth must be used inside MagazineAuthProvider");
  return value;
}