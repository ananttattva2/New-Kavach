import { z } from "zod";
import { USER_ROLES } from "@/lib/roles";
import { PERMISSION_IDS } from "@/lib/permissions";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(128),
  remember: z.boolean().default(false),
});

export const verifyOtpSchema = z.object({
  challengeId: z.string().regex(/^[a-f\d]{24}$/i, "The verification request is invalid."),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export const resendOtpSchema = z.object({
  challengeId: z.string().regex(/^[a-f\d]{24}$/i, "The verification request is invalid."),
});

export const createUserInviteSchema = z.object({
  name: z.string().trim().min(2, "Enter the user's name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254).transform((value) => value.toLowerCase()),
  role: z.enum(USER_ROLES),
  permissions: z.array(z.enum(PERMISSION_IDS)).max(PERMISSION_IDS.length),
  supplierName: z.string().trim().max(200).optional(),
});

export const acceptUserInviteSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This invitation link is invalid."),
  password: z.string().min(12, "Use a password with at least 12 characters.").max(128),
});

export const createUserSchema = createUserInviteSchema.extend({
  password: z.string().min(12, "Use a password with at least 12 characters.")
    .refine((password) => new TextEncoder().encode(password).length <= 72, "Use a password of at most 72 bytes."),
});
