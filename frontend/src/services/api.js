const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const detail = data?.detail
      ? Array.isArray(data.detail)
        ? data.detail.map((e) => e.msg).join(', ')
        : data.detail
      : `Request failed with status ${response.status}`;
    throw new Error(detail);
  }

  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getDepartments: () => request('/api/departments'),
  getDoctors: (department = '') =>
    request(`/api/doctors${department ? `?department=${encodeURIComponent(department)}` : ''}`),
  getFaqs: () => request('/api/faqs'),

  sendChat: (payload) =>
    request('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createAppointmentRequest: (payload) =>
    request('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (username, password) =>
    request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getAdminAppointments: (token, { search = '', status = '' } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    const qs = params.toString();
    return request(`/api/appointments${qs ? `?${qs}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  updateAppointmentStatus: (token, requestId, payload) =>
    request(`/api/appointments/${encodeURIComponent(requestId)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
};
