import React, {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "./api";

type User = {
  _id: string;
  name: string;
  email: string;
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

const SessionContext = createContext<SessionContextType | undefined>(
  undefined
);

export function SessionProvider({
  children
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSession() {
      try {
        const savedUser = await AsyncStorage.getItem("venuecart_user");

        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch (error) {
        console.log("Session loading error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadSession();
  }, []);

  async function login(email: string, password: string) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });

    await AsyncStorage.setItem("venuecart_token", data.token);
    await AsyncStorage.setItem(
      "venuecart_user",
      JSON.stringify(data.user)
    );

    setUser(data.user);
  }

  async function register(
    name: string,
    email: string,
    password: string,
    role: "customer" | "owner"
  ) {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role })
    });

    await AsyncStorage.setItem("venuecart_token", data.token);
    await AsyncStorage.setItem(
      "venuecart_user",
      JSON.stringify(data.user)
    );

    setUser(data.user);
  }

  async function logout() {
    await AsyncStorage.multiRemove([
      "venuecart_token",
      "venuecart_user"
    ]);

    setUser(null);
  }

  return (
    <SessionContext.Provider
      value={{ user, loading, login, register, logout }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession must be used inside SessionProvider");
  }

  return context;
}