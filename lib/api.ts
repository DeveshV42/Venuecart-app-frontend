
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { fetch as expoFetch } from "expo/fetch";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  "http://localhost:5000/api";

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

  if (isFormData) {
    delete headers["Content-Type"];
    delete headers["content-type"];
  } else {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let requestBody = options.body;

  // Convert JavaScript objects into JSON strings.
  if (
    requestBody &&
    !isFormData &&
    typeof requestBody !== "string"
  ) {
    requestBody = JSON.stringify(requestBody);
  }

  const fetchFunction =
    Platform.OS === "web" ? fetch : expoFetch;

  const response = await fetchFunction(
    `${API_URL}${endpoint}`,
    {
      ...options,
      headers,
      body: requestBody,
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.log("API ERROR:", {
      endpoint,
      status: response.status,
      response: data,
    });

    throw new Error(
      data.message ||
      data.error ||
      `Request failed: ${response.status}`
    );
  }

  return data;
}
