import { z } from 'zod'

// Limits mirror TopicLabelRequest (API repository: docs/api.md, Administration).

export const topicLabelSchema = z
  .string()
  .trim()
  .min(1, 'Saisissez le nom du thème.')
  .max(50, 'Le nom ne doit pas dépasser 50 caractères.')
  .regex(/[\p{L}\p{N}]/u, 'Le nom doit contenir au moins une lettre ou un chiffre.')

export const topicSchema = z.object({ label: topicLabelSchema })

export type TopicValues = z.infer<typeof topicSchema>
