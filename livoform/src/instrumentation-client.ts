import * as Sentry from "@sentry/nextjs";
import { APP_BUILD, SENTRY_RELEASE } from "@/content/releases";
import { isNoise, scrub } from "@/lib/sentryScrub";
import { guardTranslatedPages } from "@/lib/translateGuard";

guardTranslatedPages();

/**
 * Browser error tracking (Sentry), on only when NEXT_PUBLIC_SENTRY_DSN is
 * set: uncaught errors, and what the error pages catch (lib/reportError).
 * No performance tracing, no session replay, nothing about the visitor.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
    // The public version groups errors; the build tells deploys of it apart.
    release: SENTRY_RELEASE,
    dist: APP_BUILD,
    tracesSampleRate: 0,
    beforeSend: (event) => (isNoise(event) ? null : scrub(event)),
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
