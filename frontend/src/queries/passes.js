import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const passKeys = {
  all: ['passes'],
  student: (studentId) => ['passes', 'student', studentId],
  active: (studentId) => ['passes', 'active', studentId],
  pending: () => ['passes', 'pending'],
  archived: (studentId) => ['passes', 'archived', studentId || ''],
  guardActive: () => ['passes', 'guard-active'],
  verify: (studentId) => ['passes', 'verify', studentId],
};

export function useStudentPasses(studentId, options = {}) {
  return useQuery({
    queryKey: passKeys.student(studentId),
    queryFn: () => api.getStudentPasses(studentId),
    enabled: Boolean(studentId),
    ...options,
  });
}

export function useActivePass(studentId, options = {}) {
  return useQuery({
    queryKey: passKeys.active(studentId),
    queryFn: () => api.getActivePass(studentId),
    enabled: Boolean(studentId),
    ...options,
  });
}

export function usePendingPasses(options = {}) {
  return useQuery({
    queryKey: passKeys.pending(),
    queryFn: () => api.getPendingPasses(),
    refetchInterval: 10_000,
    ...options,
  });
}

export function useArchivedPasses(studentId, options = {}) {
  return useQuery({
    queryKey: passKeys.archived(studentId),
    queryFn: () => api.getArchivedPasses(studentId || undefined),
    ...options,
  });
}

export function useGuardActivePasses(options = {}) {
  return useQuery({
    queryKey: passKeys.guardActive(),
    queryFn: () => api.getGuardActivePasses(),
    refetchInterval: 15_000,
    ...options,
  });
}

export function useSubmitPass(studentId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.submitPass(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: passKeys.student(studentId) });
      qc.invalidateQueries({ queryKey: passKeys.active(studentId) });
      qc.invalidateQueries({ queryKey: passKeys.pending() });
    },
  });
}

export function useApprovePass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (passId) => api.approvePass(passId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['passes'] });
    },
  });
}

export function useRejectPass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ passId, reason }) => api.rejectPass(passId, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['passes'] });
    },
  });
}

export function useVerifyPass() {
  return useMutation({
    mutationFn: (studentId) => api.verifyPass(studentId),
  });
}

export function useCheckOutPass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (passId) => api.checkOutPass(passId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['passes'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useCheckInPass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (passId) => api.checkInPass(passId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['passes'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useResetDatabase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.resetDatabase(),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useSeedMockData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (count = 10) => api.seedMockData(count),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['passes'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
