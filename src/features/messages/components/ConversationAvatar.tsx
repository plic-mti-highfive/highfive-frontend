import type { UserSummary } from "@/domain";
import { Avatar } from "@shared/ui";
import { getAccent } from "@shared/lib/accent";
import { accentAttributes } from "@shared/lib/accentColor";
import { cn } from "@shared/lib/cn";

/**
 * Vignette d'une conversation : la personne en rond pour un échange direct,
 * une tuile dans l'accent du projet pour son canal (même couleur que sa
 * carte), une tuile neutre aux initiales pour un groupe.
 */
export function ConversationAvatar({
  title,
  people,
  project,
  className,
}: {
  title: string;
  people: UserSummary[];
  /** Projet miroité par un canal : teinte la tuile. */
  project?: { id: string; accent?: string };
  /** Taille portée par l'appelant (`size-11` en liste, `size-10` en en-tête). */
  className: string;
}) {
  if (people.length === 1 && !project) {
    const person = people[0];
    return (
      <Avatar
        name={person.displayName ?? person.username}
        src={person.avatar}
        className={className}
      />
    );
  }
  const initials = title.replace(/^@/, "").slice(0, project ? 1 : 2);
  return (
    <span
      aria-hidden="true"
      {...(project
        ? accentAttributes(project.accent, getAccent(project.id))
        : {})}
      className={cn(
        className,
        "flex shrink-0 items-center justify-center rounded-md text-body-md font-semibold uppercase",
        project
          ? "bg-[var(--accent-base)] text-[var(--accent-poster-ink)]"
          : "bg-muted text-muted-foreground",
      )}
    >
      {initials}
    </span>
  );
}
