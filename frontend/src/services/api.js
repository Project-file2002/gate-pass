import { API_BASE_URL } from '../config';

class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(method, path, body = null) {
  const url = `${API_BASE_URL}${path}`;
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };

  if (body) options.body = JSON.stringify(body);

  try {
    const res = await fetch(url, options);
    const data = await res.json();

    if (!res.ok) {
      throw new ApiError(
        data.error || `Request failed with status ${res.status}`,
        res.status,
        data
      );
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      'Network error - unable to reach the server. Check your connection.',
      0,
      null
    );
  }
}

const api = {
  // ── Student endpoints ──
  getStudentPasses: (studentId) => request('GET', `/gatepass/student/${studentId}`),
  getActivePass: (studentId) => request('GET', `/gatepass/student/${studentId}/active`),
  submitPass: (data) => request('POST', '/gatepass', data),

  // ── Warden endpoints ──
  getPendingPasses: () => request('GET', '/gatepass/pending'),
  getArchivedPasses: (studentId) => {
    const qs = studentId ? `?studentId=${studentId}` : '';
    return request('GET', `/gatepass/archived${qs}`);
  },
  approvePass: (passId) => request('PATCH', `/gatepass/${passId}/approve`),
  rejectPass: (passId, reason) => request('PATCH', `/gatepass/${passId}/reject`, { rejectionReason: reason }),

  // ── Guard endpoints ──
  getGuardActivePasses: () => request('GET', '/gatepass/guard/active'),
  verifyPass: (studentId) => request('GET', `/gatepass/verify/${studentId}`),

  // ── Log endpoints ──
  getLogFiles: () => request('GET', '/gatepass/logs'),
  getLogFile: (fileName) => request('GET', `/gatepass/logs/${fileName}`),

  // ── Admin / Testing ──
  resetDatabase: () => request('POST', '/admin/reset'),
};

export { api, ApiError };
