import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const wardenKeys = {
  all: ['wardens'],
  list: () => ['wardens', 'list'],
};

export function useWardens(options = {}) {
  return useQuery({
    queryKey: wardenKeys.list(),
    queryFn: () => api.getWardens(),
    ...options,
  });
}

export function useCreateWarden() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => api.createWarden(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: wardenKeys.all }),
  });
}

export function useDeleteWarden() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (wardenId) => api.deleteWarden(wardenId),
    onSuccess: () => qc.invalidateQueries({ queryKey: wardenKeys.all }),
  });
}

export function useToggleWarden() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (wardenId) => api.toggleWarden(wardenId),
    onSuccess: () => qc.invalidateQueries({ queryKey: wardenKeys.all }),
  });
}

export function useAdminLogin() {
  return useMutation({
    mutationFn: ({ username, password }) => api.adminLogin(username, password),
  });
}

export function useWardenLogin() {
  return useMutation({
    mutationFn: (wardenId) => api.wardenLogin(wardenId),
  });
}
