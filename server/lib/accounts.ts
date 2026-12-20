import { one } from "./db";
import { HttpError, isUniqueViolation, optionalString } from "./http";
import { hashPassword, validatePassword } from "./password";
import { normalizeUsername, type TokenUser } from "./security";

export const VALID_ROLES = ["player", "coach", "specialist", "nutritionist", "admin"] as const;
export type Role = (typeof VALID_ROLES)[number];

/** Roles the public website is allowed to self-register as. */
export const PUBLIC_SIGNUP_ROLES = ["coach", "nutritionist"] as const;
export type PublicSignupRole = (typeof PUBLIC_SIGNUP_ROLES)[number];

/**
 * Validates the role picked on the public signup form. Admin and player are
 * deliberately rejected: admins are provisioned through the admin-only user
 * APIs/seed process, and players only sign up from the mobile application.
 */
export function parsePublicSignupRole(value: unknown): PublicSignupRole {
  if (value === undefined || value === null || value === "") {
    throw new HttpError(422, `Role is required. Allowed: ${PUBLIC_SIGNUP_ROLES.join(", ")}`);
  }
  const role = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (role === "admin") {
    throw new HttpError(403, "Admin accounts cannot be created through public registration");
  }
  if (role === "player") {
    throw new HttpError(403, "Player accounts are only available through the mobile application");
  }
  if (!PUBLIC_SIGNUP_ROLES.includes(role as PublicSignupRole)) {
    throw new HttpError(422, `Invalid role for public registration. Allowed: ${PUBLIC_SIGNUP_ROLES.join(", ")}`);
  }
  return role as PublicSignupRole;
}

export type ProfileRow = {
  id: string;
  username: string | null;
  email: string | null;
  full_name: string;
  role: string;
  phone: string | null;
  preferred_language: string;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateAccountInput = {
  username: unknown;
  password: unknown;
  email?: unknown;
  full_name?: unknown;
  role?: string;
  phone?: unknown;
  preferred_language?: unknown;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createAccount(input: CreateAccountInput): Promise<ProfileRow> {
  const username = normalizeUsername(input.username);
  const password = validatePassword(input.password);

  const emailRaw = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const email = emailRaw || `${username}@users.local`;
  if (!EMAIL_PATTERN.test(email)) {
    throw new HttpError(422, "Invalid email");
  }

  const fullNameRaw = typeof input.full_name === "string" ? input.full_name.trim() : "";
  const fullName = fullNameRaw || username;
  if (fullName.length < 2 || fullName.length > 255) {
    throw new HttpError(422, "full_name must be between 2 and 255 characters");
  }

  const role = (input.role ?? "player") as Role;
  if (!VALID_ROLES.includes(role)) {
    throw new HttpError(422, `Invalid role. Allowed: ${VALID_ROLES.join(", ")}`);
  }

  const existing = await one<{ id: string }>(
    `select id from public.profiles
     where lower(email) = $1 or (username is not null and lower(username) = $2)
     limit 1`,
    [email, username],
  );
  if (existing) {
    throw new HttpError(409, "Username or email already registered");
  }

  const passwordHash = await hashPassword(password);

  try {
    const profile = await one<ProfileRow>(
      `insert into public.profiles
         (username, email, password_hash, full_name, role, phone, preferred_language, is_active)
       values ($1, $2, $3, $4, $5, $6, $7, true)
       returning id, username, email, full_name, role, phone, preferred_language,
                 avatar_url, is_active, created_at, updated_at`,
      [
        username,
        email,
        passwordHash,
        fullName,
        role,
        optionalString(input.phone),
        optionalString(input.preferred_language, "fr"),
      ],
    );
    if (!profile) {
      throw new HttpError(500, "Failed to create account");
    }
    return profile;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError(409, "Username or email already registered");
    }
    throw error;
  }
}

export function toTokenUser(profile: ProfileRow): TokenUser {
  return {
    id: profile.id,
    email: profile.email ?? "",
    username: profile.username ?? "",
    role: profile.role,
    full_name: profile.full_name,
  };
}

/** Remove secrets before sending a profile row to a client. */
export function stripPassword<T extends Record<string, unknown>>(row: T): Omit<T, "password_hash"> {
  const copy: Record<string, unknown> = { ...row };
  delete copy.password_hash;
  return copy as Omit<T, "password_hash">;
}
