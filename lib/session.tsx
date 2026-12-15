
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "./api";
import { router } from "expo-router";

type User = {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: "customer" | "owner" | "admin";
};

type SessionContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    role: "customer" | "owner"
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const TOKEN_KEY = "venuecart_token";
const USER_KEY = "venuecart_user";

const SessionContext = createContext<
  SessionContextType | undefined
>(undefined);

export function SessionProvider({
  children
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore saved session
  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      try {
        const [token, savedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY)
        ]);

        if (!token || !savedUser) {
          await AsyncStorage.multiRemove([
            TOKEN_KEY,
            USER_KEY
          ]);

          if (mounted) {
            setUser(null);
          }

          return;
        }

        const parsedUser: User = JSON.parse(savedUser);

        if (
          !parsedUser ||
          !parsedUser.email ||
          !["customer", "owner", "admin"].includes(
            parsedUser.role
          )
        ) {
          await AsyncStorage.multiRemove([
            TOKEN_KEY,
            USER_KEY
          ]);

          if (mounted) {
            setUser(null);
          }

          return;
        }

        if (mounted) {
          setUser(parsedUser);
        }

      } catch (error) {
        console.log("SESSION RESTORE ERROR:", error);

        await AsyncStorage.multiRemove([
          TOKEN_KEY,
          USER_KEY
        ]);

        if (mounted) {
          setUser(null);
        }

      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      mounted = false;
    };
  }, []);

  // Save token and user
  async function saveSession(data: any) {
    const token = data?.token;
    const userData = data?.user;

    if (
      typeof token !== "string" ||
      !token.trim() ||
      !userData ||
      !userData.role ||
      !userData.email
    ) {
      throw new Error(
        "Invalid login response. Token or user information missing."
      );
    }

    const normalizedUser: User = {
      ...userData,
      _id: userData._id || userData.id
    };

    await AsyncStorage.multiSet([
      [TOKEN_KEY, token.trim()],
      [USER_KEY, JSON.stringify(normalizedUser)]
    ]);

    setUser(normalizedUser);
  }

  // Login
  async function login(
    email: string,
    password: string
  ) {
    try {
      const normalizedEmail = email.trim().toLowerCase();

      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          password
        })
      });

      await saveSession(data);

      router.replace("/");

    } catch (error: any) {
      console.log("LOGIN ERROR:", error?.message);
      throw error;
    }
  }

  // Register
  async function register(
    name: string,
    email: string,
    password: string,
    role: "customer" | "owner"
  ) {
    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role
        })
      });

      await saveSession(data);

      router.replace("/");

    } catch (error: any) {
      console.log("REGISTER ERROR:", error?.message);
      throw error;
    }
  }

  // Logout
  async function logout() {
    try {
      await AsyncStorage.multiRemove([
        TOKEN_KEY,
        USER_KEY
      ]);

      setUser(null);

      // Replace login screen without dismissAll
      router.replace("/login");

    } catch (error) {
      console.log("LOGOUT ERROR:", error);
      throw error;
    }
  }

  return (
    <SessionContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error(
      "useSession must be used inside SessionProvider"
    );
  }

  return context;
}
