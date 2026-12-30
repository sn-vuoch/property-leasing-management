import { getTestSession } from "../support/session";

/**
 * Test replacement for the NextAuth request boundary. It provides only an
 * account id to the application; every permission is still loaded from the
 * database by the real server code.
 */
export async function auth() {
  const session = getTestSession();

  if (!session) {
    return null;
  }

  return {
    user: {
      id: String(session.user_id),
      name: session.username,
    },
    expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  };
}

export async function signIn(): Promise<never> {
  throw new Error("Credential sign-in is outside these server-side tests.");
}

export async function signOut(): Promise<void> {
  // Logout is intentionally not part of the authorization tests.
}

export const handlers = {
  GET: async () => new Response(null, { status: 204 }),
  POST: async () => new Response(null, { status: 204 }),
};
