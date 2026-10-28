import type { StoryBase } from "@/components/site/StoryPage";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StoryMark } from "@/components/site/StoryMark";
import { LazyStoryScene } from "@/components/site/scenes/LazyScene";
import { NearView } from "@/components/site/NearView";
import type { Story } from "@/content/features";

/** A feature as a card, its scene playing small above the words. */
export function SceneCard({
  story,
  base,
  wide,
  half,
  full,
}: {
  story: Story;
  base: StoryBase;
  wide?: boolean;
  /** Half the row, beside another half. */
  half?: boolean;
  /** Spans the whole row, for a card that would otherwise sit alone at the end. */
  full?: boolean;
}) {
  return (
    <Link href={`/${base}/${story.slug}`} className="lf-scard" data-wide={wide || full || undefined} data-half={half || undefined} data-full={full || undefined}>
      <span className="lf-scard-scene" aria-hidden>
        <NearView>
          <LazyStoryScene slug={story.slug} compact />
        </NearView>
      </span>
      <span className="lf-scard-copy">
        <span className="lf-scard-kicker">
          <StoryMark slug={story.slug} icon={story.icon} size={14} /> {story.name}
        </span>
        <b>{story.title}</b>
        <span className="lf-scard-foot">
          <span className="lf-scard-go">
            Explore <ArrowRight size={14} strokeWidth={2} aria-hidden />
          </span>
        </span>
      </span>
    </Link>
  );
}
