import * as Sentry from "@sentry/nextjs";
import { APP_BUILD, SENTRY_RELEASE } from "@/content/releases";
import { scrub } from "@/lib/sentryScrub";

/**
 * Server-side error tracking (Sentry), on only when NEXT_PUBLIC_SENTRY_DSN
 * is set. Errors in pages and route handlers are reported through
 * onRequestError; nothing about the visitor is attached (lib/sentryScrub).
 */
export async function register() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? "development",
    // The public version groups errors; the build tells deploys of it apart.
    release: SENTRY_RELEASE,
    dist: APP_BUILD,
    tracesSampleRate: 0,
    beforeSend: scrub,
  });
}

export const onRequestError = Sentry.captureRequestError;
