import { createContext, useContext, useState, useCallback, useMemo } from 'react';

const AuthContext = createContext(null);
const STUDENT_KEY = 'gp_student_id';

export function AuthProvider({ children }) {
  const [studentId, setStudentId] = useState(
    () => localStorage.getItem(STUDENT_KEY) || ''
  );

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

  const value = useMemo(
    () => ({ studentId, loginStudent, logoutStudent }),
    [studentId, loginStudent, logoutStudent]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
