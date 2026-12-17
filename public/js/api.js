async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  me: () => request("/api/auth/me"),
  login: (email, password) => request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => request("/api/auth/logout", { method: "POST", body: "{}" }),
  meta: () => request("/api/meta"),
  list: (filters = {}) => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    return request(`/api/requests?${params}`);
  },
  detail: (id) => request(`/api/requests/${id}`),
  create: (payload) => request("/api/requests", { method: "POST", body: JSON.stringify(payload) }),
  updateStatus: (id, status, note) => request(`/api/requests/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, note }) }),
  cancel: (id) => request(`/api/requests/${id}`, { method: "DELETE" })
};
