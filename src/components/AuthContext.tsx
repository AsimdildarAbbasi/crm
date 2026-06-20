import React, { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth, loginWithGoogle, logoutUser } from "../lib/firebase.ts";
import axios from "axios";

export interface DbProfile {
  dbId: number;
  dbRole: string;
  dbName: string;
  email: string;
  uid: string;
}

interface AuthContextType {
  user: User | null;
  dbProfile: DbProfile | null;
  loading: boolean;
  token: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  dbProfile: null,
  loading: true,
  token: null,
  signIn: async () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [dbProfile, setDbProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [token, setToken] = useState<string | null>(null);

  const fetchProfile = async (firebaseUser: User, idToken: string) => {
    try {
      const response = await axios.get("/api/users/profile", {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      setDbProfile(response.data);
    } catch (error) {
      console.error("Failed to load backend CRM profile mapping:", error);
      setDbProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (user && token) {
      await fetchProfile(user, token);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken(true);
          setToken(idToken);
          setUser(firebaseUser);
          await fetchProfile(firebaseUser, idToken);
        } catch (err) {
          console.error("Token retrieval failed:", err);
          setUser(null);
          setToken(null);
          setDbProfile(null);
        }
      } else {
        setUser(null);
        setToken(null);
        setDbProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (e) {
      console.error("Google sign in exception:", e);
      setLoading(false);
      throw e;
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      await logoutUser();
      setUser(null);
      setToken(null);
      setDbProfile(null);
    } catch (e) {
      console.error("Sign out fail:", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, dbProfile, loading, token, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
