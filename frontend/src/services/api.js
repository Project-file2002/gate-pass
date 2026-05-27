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

  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new ApiError(
      'Network error — unable to reach the server. Check your connection.',
      0,
      null
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    if (!res.ok) {
      throw new ApiError(`Request failed with status ${res.status}`, res.status, null);
    }
  }

  if (!res.ok) {
    throw new ApiError(
      (data && data.error) || `Request failed with status ${res.status}`,
      res.status,
      data
    );
  }

  return data;
}

export const api = {
  getStudentPasses: (studentId) => request('GET', `/gatepass/student/${studentId}`),
  getActivePass: (studentId) => request('GET', `/gatepass/student/${studentId}/active`),
  submitPass: (data) => request('POST', '/gatepass', data),

  getPendingPasses: () => request('GET', '/gatepass/pending'),
  getArchivedPasses: (studentId) => {
    const qs = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
    return request('GET', `/gatepass/archived${qs}`);
  },
  approvePass: (passId) => request('PATCH', `/gatepass/${passId}/approve`),
  rejectPass: (passId, reason) =>
    request('PATCH', `/gatepass/${passId}/reject`, { rejectionReason: reason }),

  getGuardActivePasses: () => request('GET', '/gatepass/guard/active'),
  verifyPass: (studentId) => request('GET', `/gatepass/verify/${studentId}`),
  checkOutPass: (passId) => request('POST', `/gatepass/${passId}/checkout`),
  checkInPass: (passId) => request('POST', `/gatepass/${passId}/checkin`),

  getLogFiles: () => request('GET', '/gatepass/logs'),
  getLogFile: (fileName) => request('GET', `/gatepass/logs/${fileName}`),

  getNotifications: (portal, studentId) => {
    const qs =
      `?portal=${portal}` + (studentId ? `&studentId=${encodeURIComponent(studentId)}` : '');
    return request('GET', `/notification${qs}`);
  },
  markNotificationRead: (id) => request('POST', `/notification/${id}/read`),
  markAllNotificationsRead: (portal, studentId) => {
    const qs =
      `?portal=${portal}` + (studentId ? `&studentId=${encodeURIComponent(studentId)}` : '');
    return request('POST', `/notification/read-all${qs}`);
  },

  resetDatabase: () => request('POST', '/admin/reset'),
  seedMockData: (count = 10) => request('POST', `/admin/seed?count=${count}`),
};

export { ApiError };
