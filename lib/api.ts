
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { fetch as expoFetch } from "expo/fetch";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  "https://venuecart-app-backend.vercel.app/api"
).replace(/\/+$/, "");

const fetchFunction =
  Platform.OS === "web" ? fetch : expoFetch;

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
) {
  const startTime = Date.now();

  const cleanEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = `${API_URL}${cleanEndpoint}`;

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...((options.headers || {}) as Record<string, string>),
  };

  if (!isFormData && options.body != null) {
    headers["Content-Type"] = "application/json";
  }

  // Read authentication token
  const token = await AsyncStorage.getItem("venuecart_token");

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let requestBody = options.body;

  if (
    requestBody &&
    !isFormData &&
    typeof requestBody !== "string"
  ) {
    requestBody = JSON.stringify(requestBody);
  }

  try {
    const response = await fetchFunction(url, {
      ...options,
      headers,
      body: requestBody,
    });

    const responseText = await response.text();

    let data: any = {};

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = {
        message: responseText || "Invalid server response.",
      };
    }

    const duration = Date.now() - startTime;

    if (duration > 1500) {
      console.warn("SLOW API:", {
        endpoint: cleanEndpoint,
        duration: `${duration}ms`,
        status: response.status,
      });
    }

    if (!response.ok) {
      console.error("API ERROR:", {
        endpoint: cleanEndpoint,
        status: response.status,
        response: data,
      });

      throw new Error(
        data?.message ||
        data?.error ||
        `Request failed with status ${response.status}`
      );
    }

    return data;

  } catch (error: any) {
    console.error("API REQUEST FAILED:", {
      endpoint: cleanEndpoint,
      duration: `${Date.now() - startTime}ms`,
      error: error?.message,
    });

    throw error;
  }
}
