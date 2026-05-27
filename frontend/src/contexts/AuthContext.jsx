import { createContext, useContext, useState, useCallback, useMemo } from 'react';

const AuthContext = createContext(null);
const STUDENT_KEY = 'gp_student_id';
const ADMIN_KEY = 'gp_admin_session';
const WARDEN_KEY = 'gp_warden';

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [studentId, setStudentId] = useState(
    () => localStorage.getItem(STUDENT_KEY) || ''
  );
  const [admin, setAdmin] = useState(() => readJson(ADMIN_KEY));
  const [warden, setWarden] = useState(() => readJson(WARDEN_KEY));

  const loginStudent = useCallback((id) => {
    const trimmed = String(id || '').trim();
    if (!trimmed) return;
    localStorage.setItem(STUDENT_KEY, trimmed);
    setStudentId(trimmed);
  }, []);

  const logoutStudent = useCallback(() => {
    localStorage.removeItem(STUDENT_KEY);
    setStudentId('');
  }, []);

  const loginAdmin = useCallback((info) => {
    const session = { username: info?.username || 'admin', issuedAt: info?.issuedAt || new Date().toISOString() };
    localStorage.setItem(ADMIN_KEY, JSON.stringify(session));
    setAdmin(session);
  }, []);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem(ADMIN_KEY);
    setAdmin(null);
  }, []);

  const loginWarden = useCallback((wardenObj) => {
    if (!wardenObj?.wardenId) return;
    localStorage.setItem(WARDEN_KEY, JSON.stringify(wardenObj));
    setWarden(wardenObj);
  }, []);

  const logoutWarden = useCallback(() => {
    localStorage.removeItem(WARDEN_KEY);
    setWarden(null);
  }, []);

  const value = useMemo(
    () => ({
      studentId,
      loginStudent,
      logoutStudent,
      admin,
      loginAdmin,
      logoutAdmin,
      warden,
      loginWarden,
      logoutWarden,
    }),
    [studentId, loginStudent, logoutStudent, admin, loginAdmin, logoutAdmin, warden, loginWarden, logoutWarden]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
