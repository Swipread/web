import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { api, unwrap } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { session } from '../../lib/session'
import { tracker } from '../tracking/tracker'
import { useToast } from '../../ui/feedback/toastContext'
import type { PasswordValues, ProfileValues } from './schemas'

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ProfileValues) => unwrap(api.PATCH('/v1/me', { body })),
    onSuccess: (me) => queryClient.setQueryData(queryKeys.me, me),
  })
}

/** Changes the password; the API signs out the reader's other devices and keeps this session. */
export function useChangePassword() {
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: PasswordValues) =>
      unwrap(api.PUT('/v1/auth/password', { body: { currentPassword, newPassword } })),
  })
}

/**
 * Deletes the account. The token is refused afterwards, so everything tied to the session goes:
 * pending events (their data is deleted anyway), the session and the cache.
 */
export function useDeleteAccount() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/v1/me')),
    onSuccess: () => {
      tracker.clear()
      session.clear()
      queryClient.clear()
      void navigate('/connexion', { replace: true })
      toast.show('Votre compte a été supprimé')
    },
  })
}
