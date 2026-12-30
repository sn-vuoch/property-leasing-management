export type TestSession = {
  user_id: number;
  username: string;
};

let currentSession: TestSession | null = null;

export function signInAs(session: TestSession): void {
  currentSession = session;
}

export function resetTestSession(): void {
  currentSession = null;
}

export function getTestSession(): TestSession | null {
  return currentSession;
}
