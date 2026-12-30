import Link from "next/link";

import { card, pageShell, secondaryLink } from "./styles";

export function AccessDenied({ message }: { message: string }) {
  return (
    <main className={`${pageShell} items-center justify-center`}>
      <section className={`${card} w-full max-w-xl p-8 text-center`}>
        <p className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
          Access denied
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Permission required
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {message}
        </p>
        <Link href="/" className={`mt-6 ${secondaryLink}`}>
          Back to dashboard
        </Link>
      </section>
    </main>
  );
}
