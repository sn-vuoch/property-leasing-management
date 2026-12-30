"use server";

import { AuthError } from "next-auth";

import { signIn } from "@/auth";
import { loginSchema } from "@/lib/auth-schema";

export async function login(
  _previousState: string | null,
  formData: FormData,
): Promise<string | null> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return (
      parsed.error.issues[0]?.message ??
      "Please check your username and password."
    );
  }

  try {
    return await signIn("credentials", {
      username: parsed.data.username,
      password: parsed.data.password,
      redirectTo: "/",
      redirect: true,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return "Invalid username or password.";
    }

    throw error;
  }
}
