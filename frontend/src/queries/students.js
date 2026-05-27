import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const studentKeys = {
  all: ['students'],
  list: (wardenId) => ['students', 'list', wardenId || 'all'],
  exists: (studentId) => ['students', 'exists', studentId],
};

export function useStudents(wardenId, options = {}) {
  return useQuery({
    queryKey: studentKeys.list(wardenId),
    queryFn: () => api.getStudents(wardenId),
    ...options,
  });
}

export function useStudentExists(studentId, options = {}) {
  return useQuery({
    queryKey: studentKeys.exists(studentId),
    queryFn: () => api.studentExists(studentId),
    enabled: Boolean(studentId),
    ...options,
  });
}

export function useUploadStudents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wardenId, rows }) => api.uploadStudents(wardenId, rows),
    onSuccess: () => qc.invalidateQueries({ queryKey: studentKeys.all }),
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId) => api.deleteStudent(studentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: studentKeys.all }),
  });
}

export function useToggleStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId) => api.toggleStudent(studentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: studentKeys.all }),
  });
}
