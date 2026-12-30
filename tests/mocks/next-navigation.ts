export class RedirectError extends Error {
  constructor(public readonly destination: string) {
    super(`Redirected to ${destination}`);
    this.name = "RedirectError";
  }
}

export class NotFoundError extends Error {
  constructor() {
    super("The route called notFound().");
    this.name = "NotFoundError";
  }
}

export const RedirectType = {
  push: "push",
  replace: "replace",
} as const;

export function redirect(destination: string): never {
  throw new RedirectError(destination);
}

export function permanentRedirect(destination: string): never {
  throw new RedirectError(destination);
}

export function notFound(): never {
  throw new NotFoundError();
}

export function forbidden(): never {
  throw new Error("forbidden() is not expected in these tests.");
}

export function unauthorized(): never {
  throw new Error("unauthorized() is not expected in these tests.");
}

export function useRouter() {
  throw new Error("useRouter() is not expected in these tests.");
}

export function usePathname(): string {
  return "/";
}

export function useParams(): Record<string, string> {
  return {};
}

export function useSearchParams(): URLSearchParams {
  return new URLSearchParams();
}
