// src/utils/api.js
import { useAuth } from "../context/AuthContext";

export function useApi() {
  const { token } = useAuth();

  const apiFetch = async (url, options = {}) => {
    if (!token) {
      throw new Error("No authentication token available");
    }

    const res = await fetch(`http://localhost:5000/api${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(`API error: ${res.status} - ${errorData.error || res.statusText}`);
    }

    return res.json();
  };

  return { apiFetch };
}
