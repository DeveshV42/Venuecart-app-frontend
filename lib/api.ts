import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { fetch as expoFetch } from "expo/fetch";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  "https://venuecart-app-backend.vercel.app/api"
).replace(/\/+$/, "");

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
) {
  const token = await AsyncStorage.getItem("venuecart_token");

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  // FormData: Let fetch automatically set multipart boundary.
  if (isFormData) {
    delete headers["Content-Type"];
    delete headers["content-type"];
  } else {
    headers["Content-Type"] = "application/json";
  }

  // Authentication
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let requestBody = options.body;

  // Convert objects to JSON, but never stringify FormData.
  if (
    requestBody &&
    !isFormData &&
    typeof requestBody !== "string"
  ) {
    requestBody = JSON.stringify(requestBody);
  }

  const fetchFunction =
    Platform.OS === "web" ? fetch : expoFetch;

  const cleanEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = `${API_URL}${cleanEndpoint}`;

  let response: Response;

  try {
    response = await fetchFunction(url, {
      ...options,
      headers,
      body: requestBody,
    });
  } catch (error: any) {
    console.error("NETWORK ERROR:", error);

    throw new Error(
      error?.message ||
      "Unable to connect to server. Please check your internet connection."
    );
  }

  const responseText = await response.text();

  let data: any = {};

  try {
    data = responseText
      ? JSON.parse(responseText)
      : {};
  } catch {
    data = {
      message: responseText || "Invalid server response.",
    };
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
}

