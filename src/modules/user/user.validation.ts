import { z } from "zod";
import { Role, Status } from "@prisma/client";


const name = z.string().min(2, "Name must be at least 2 characters");

const email = z.string().email("Invalid email format");

const password = z.string().min(6, "Password must be at least 6 characters");

//creation of USer
export const createUserSchema = z.object({
  body: z
    .object({
      name,
      email,
      password,
      role: z.enum(Role).optional(),
    })
    .strict(),
});

//update self
export const updateUserSchema = z.object({
  body: z
    .object({
      name: name.optional(),
      email: email.optional(),
      password: password.optional(),
    })
    .strict()
    .refine(
      (data) => Object.keys(data).length > 0,
      {
        message: "At least one field must be provided",
      }
    ),
});

//update role for admin
export const updateUserRoleSchema = z.object({
  body: z.object({
    role: z.enum(Object.values(Role) as [string, ...string[]]),
  }),
});

// Update Status for admin

export const updateUserStatusSchema = z.object({
  body: z
    .object({
      status: z.enum(Status),
    })
    .strict(),
});

//user id paraam validation
export const userIdParamSchema = z.object({
  params: z.object({
    id: z.uuid("Invalid user ID"),
  }),
});

//query validation for pagination
export const userQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});