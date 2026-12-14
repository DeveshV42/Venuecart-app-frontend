
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
) {
  const token = await AsyncStorage.getItem("venuecart_token");

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  let requestBody = options.body;

  // Convert JavaScript objects into JSON strings
  if (
    options.body &&
    typeof options.body === "object" &&
    !isFormData &&
    !(options.body instanceof Blob)
  ) {
    requestBody = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    body: requestBody,
    headers: {
      ...(isFormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed with status ${response.status}`
    );
  }

  return data;
}
