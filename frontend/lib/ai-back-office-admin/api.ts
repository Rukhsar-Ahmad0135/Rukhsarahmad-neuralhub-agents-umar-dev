// lib/api.ts
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003") + "/api/agents/ai-back-office-admin";

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Request failed");
    return data;
}