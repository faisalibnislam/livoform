import { facePhoto } from "@/lib/people";

/**
 * A made-up person's photo, filling the round avatar it is put in (which
 * keeps its own size and ring). For demos and sample data only: real
 * accounts show their own picture or initials.
 */
export function Face({ name }: { name: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 192px files, already as small as they get
    <img className="fk-face" src={facePhoto(name)} alt="" loading="lazy" decoding="async" draggable={false} />
  );
}
