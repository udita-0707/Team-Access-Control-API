import { z } from "zod";

export const createInvitationSchema = z.object({
  email: z.string().email("Invalid email format"),
  roleId: z.string().uuid("Invalid role ID"),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(1, "Invitation token is required"),
});

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
