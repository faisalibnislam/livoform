import type { Metadata } from "next";
import Link from "next/link";
import { NightSky } from "@/components/brand/NightSky";
import { PublicPage } from "@/components/site/PublicPage";
import { JsonLd, breadcrumb } from "@/components/site/JsonLd";
import { CHANGELOG } from "@/content/changelog";
import { APP_VERSION } from "@/content/releases";
import { ChangelogList } from "@/components/site/ChangelogList";
import { SITE_URL } from "@/lib/site";

const description =
  "What is new in Livoform: quizzes, AI replies and insights, logic, companies and per-seat plans, custom domains and more, newest first.";

export const metadata: Metadata = {
  title: "Changelog: what's new",
  description,
  alternates: { canonical: `${SITE_URL}/changelog` },
  openGraph: { type: "website", siteName: "Livoform", url: `${SITE_URL}/changelog`, title: "Changelog: what's new in Livoform", description },
  twitter: { card: "summary_large_image", title: "Livoform changelog", description },
};

const DAY = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

const first = CHANGELOG[CHANGELOG.length - 1]!.date;

export default function ChangelogPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            breadcrumb([
              { name: "Livoform", url: `${SITE_URL}/` },
              { name: "Changelog", url: `${SITE_URL}/changelog` },
            ]),
          ],
        }}
      />
      <PublicPage>
        <section className="lf-hero lf-story-hero">
          <NightSky />
          <div className="lf-hero-inner lf-measure">
            <nav aria-label="Breadcrumb" className="lf-crumbs">
              <Link href="/">Livoform</Link>
              <span>/</span>
              <span style={{ color: "#ffffff" }}>Changelog</span>
            </nav>
            <h1 className="lf-story-title">What is new in Livoform.</h1>
            <p className="lf-story-lead">
              Everything that changed for the people using Livoform, newest first. Plans named here are the plans
              today.
            </p>
            <ul className="lf-cmp-facts">
              <li>
                <b>{CHANGELOG.length}</b> updates
              </li>
              <li>
                <b>{CHANGELOG.filter((e) => e.tag === "New").length}</b> new features
              </li>
              <li>
                Version <b>{APP_VERSION}</b>
              </li>
              <li>Since {DAY.format(new Date(`${first}T00:00:00Z`))}</li>
            </ul>
          </div>
        </section>
        <main id="lf-main" className="lf-main lf-story-main">
          <div className="lf-measure">
            <ChangelogList entries={CHANGELOG} />
          </div>
        </main>
      </PublicPage>
    </>
  );
}
