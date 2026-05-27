import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const notificationKeys = {
  list: (portal, studentId) => ['notifications', portal, studentId || ''],
};

export function useNotifications(portal, studentId, options = {}) {
  return useQuery({
    queryKey: notificationKeys.list(portal, studentId),
    queryFn: () => api.getNotifications(portal, studentId),
    enabled: Boolean(portal),
    refetchInterval: 10_000,
    ...options,
  });
}

export function useMarkNotificationRead(portal, studentId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.markNotificationRead(id),
    onMutate: async (id) => {
      const key = notificationKeys.list(portal, studentId);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData(key);
      qc.setQueryData(key, (old) =>
        Array.isArray(old)
          ? old.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n))
          : old
      );
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) qc.setQueryData(notificationKeys.list(portal, studentId), ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.list(portal, studentId) });
    },
  });
}

export function useMarkAllNotificationsRead(portal, studentId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(portal, studentId),
    onMutate: async () => {
      const key = notificationKeys.list(portal, studentId);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData(key);
      qc.setQueryData(key, (old) =>
        Array.isArray(old) ? old.map((n) => ({ ...n, isRead: true })) : old
      );
      return { previous };
    },
    onError: (_err, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(notificationKeys.list(portal, studentId), ctx.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.list(portal, studentId) });
    },
  });
}
