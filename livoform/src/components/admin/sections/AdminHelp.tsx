"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { EmptyState } from "@/components/ui";
import { relativeTime } from "@/components/app/bits";
import { helpFor } from "@/content/help";

/**
 * Admin → Help centre. What people searched for and did not find (the
 * articles to write next), and the articles people said did not help (the
 * ones to rewrite).
 */
export function AdminHelp() {
  const data = useQuery(api.helpSignals.summary, {});
  if (!data) return null;

  return (
    <>
      <section className="lf-panel">
        <h3>Searches that found nothing</h3>
        {data.missed.length === 0 ? (
          <EmptyState title="Nothing yet" description="Terms people search for in the help centre without a match appear here." />
        ) : (
          <div className="lf-rows">
            {data.missed.map((m) => (
              <div key={m.term} className="lf-row">
                <span className="lf-row-main">
                  <span className="lf-row-title">“{m.term}”</span>
                  <span className="lf-row-meta">Last searched {relativeTime(m.lastAt)}</span>
                </span>
                <span className="lf-row-side">
                  {m.count} {m.count === 1 ? "search" : "searches"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="lf-panel">
        <h3>Was this helpful?</h3>
        {data.articles.length === 0 ? (
          <EmptyState title="No answers yet" description="Yes and No on each article appear here, least helpful first." />
        ) : (
          <div className="lf-rows">
            {data.articles.map((a) => {
              const article = helpFor(true).article(a.id);
              return (
                <div key={a.id} className="lf-row">
                  <span className="lf-row-main">
                    <span className="lf-row-title">
                      {article ? (
                        <Link href={`/help/${a.id}`} target="_blank">
                          {article.title}
                        </Link>
                      ) : (
                        a.id
                      )}
                    </span>
                    <span className="lf-row-meta">
                      {article?.category.name ?? "Removed article"} · last answer {relativeTime(a.lastAt)}
                    </span>
                  </span>
                  <span className="lf-row-side">
                    {a.yes} yes · {a.no} no
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
