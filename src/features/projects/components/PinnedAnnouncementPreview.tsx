import { Link } from "react-router-dom";

import { Avatar, Card, CardBody } from "@shared/ui";
import { PinnedPill } from "./AnnouncementCard";
import { formatExactDateTime, formatRelativeDate } from "@shared/lib/dates";
import type { AnnouncementWithAuthor } from "@/api/announcements";

/**
 * Rappel de l'annonce epinglee en tete de l'apercu (doc 13 E-10 mockup).
 * Memes pastille et ligne d'auteur que la liste des annonces ; le lien
 * porte le focus clavier, l'anneau s'affiche sur la carte.
 */
export function PinnedAnnouncementPreview({
  slug,
  announcement,
  inheritAccent = false,
}: {
  slug: string;
  announcement: AnnouncementWithAuthor;
  /** Le projet a un accent personnalise (pose sur un ancetre) : la carte l'herite au lieu du orange d'origine. */
  inheritAccent?: boolean;
}) {
  return (
    <Link
      to={`/projets/${slug}/annonces`}
      className="block rounded-lg outline-none"
    >
      <Card
        variant="interactive"
        data-accent={inheritAccent ? undefined : "orange"}
        className="in-focus-visible:outline-3 in-focus-visible:outline-offset-4 in-focus-visible:outline-ring"
      >
        <CardBody>
          <div className="flex items-center gap-2">
            <h3 className="text-heading-md font-semibold text-foreground">
              {announcement.title}
            </h3>
            <PinnedPill />
          </div>
          <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
            <Avatar
              name={
                announcement.author.displayName ?? announcement.author.username
              }
              src={announcement.author.avatar}
              size="xs"
            />
            {announcement.author.displayName ?? announcement.author.username} ·{" "}
            <time
              dateTime={announcement.publishedAt}
              title={formatExactDateTime(announcement.publishedAt)}
            >
              {formatRelativeDate(announcement.publishedAt)}
            </time>
          </p>
        </CardBody>
      </Card>
    </Link>
  );
}
