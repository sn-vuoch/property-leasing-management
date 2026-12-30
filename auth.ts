import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { loginSchema } from "@/lib/auth-schema";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const user = await prisma.userAccount.findUnique({
          where: { username: parsed.data.username },
          select: {
            user_id: true,
            username: true,
            password_hash: true,
            is_active: true,
          },
        });

        if (!user || user.is_active !== true) {
          return null;
        }

        const passwordMatches = await bcrypt.compare(
          parsed.data.password,
          user.password_hash,
        );

        if (!passwordMatches) {
          return null;
        }

        return {
          id: String(user.user_id),
          name: user.username,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const rawId = user?.id ?? token.sub;
      const userId = Number(rawId);

      if (!Number.isInteger(userId) || userId <= 0) {
        return null;
      }

      const account = await prisma.userAccount.findUnique({
        where: { user_id: userId },
        select: {
          user_id: true,
          username: true,
          is_active: true,
        },
      });

      if (!account || account.is_active !== true) {
        return null;
      }

      token.sub = String(account.user_id);
      token.name = account.username;

      return token;
    },
    session({ session, token }) {
      if (typeof token.sub === "string") {
        session.user.id = token.sub;
      }

      return session;
    },
  },
});
