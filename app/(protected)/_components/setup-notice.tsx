import Link from "next/link";

import {
  backLink,
  card,
  pageDescription,
  pageShell,
  pageTitle,
  primaryLink,
  secondaryLink,
} from "./styles";

export type SetupNoticeItem = {
  message: string;
  actionHref?: string;
  actionLabel?: string;
};

type SetupNoticeProps = {
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
  items: SetupNoticeItem[];
};

export function SetupNotice({
  title,
  description,
  backHref,
  backLabel,
  items,
}: SetupNoticeProps) {
  return (
    <main className={pageShell}>
      <Link href={backHref} className={backLink}>
        ← {backLabel}
      </Link>
      <h1 className={`mt-3 ${pageTitle}`}>{title}</h1>
      <p className={pageDescription}>{description}</p>
      <section className={`mt-8 w-full max-w-2xl p-6 ${card}`}>
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          Setup required
        </h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
          {items.map((item) => (
            <li key={item.message}>{item.message}</li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {items.map((item) =>
            item.actionHref && item.actionLabel ? (
              <Link
                key={item.message}
                href={item.actionHref}
                className={primaryLink}
              >
                {item.actionLabel}
              </Link>
            ) : null,
          )}
          <Link href={backHref} className={secondaryLink}>
            Back
          </Link>
        </div>
      </section>
    </main>
  );
}
