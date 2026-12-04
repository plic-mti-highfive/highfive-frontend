import { Plus } from "lucide-react";

import { Avatar, Section } from "@shared/ui";
import type { TeamMember } from "@/api/memberships";
import type { Need } from "@/domain";
import { ROLE_LABEL } from "../lib/labels";

const MAX_MEMBERS = 9;

/**
 * « L'equipe » (refonte, d'apres « Fiche · Equipe ») : ce qui est propre a
 * HighFive, une equipe qui se forme. Membres et profils recherches sont les
 * places d'une meme grille ; les places ouvertes en pointilles. Les besoins
 * pourvus ne sont pas repetes (le membre est deja dans la grille).
 */
export function ProjectNeeds({
  needs,
  members,
}: {
  needs: Need[];
  members: TeamMember[];
}) {
  const open = needs.filter((need) => !need.fulfilled);
  if (members.length === 0 && open.length === 0) return null;

  const shown = members.slice(0, MAX_MEMBERS);
  const summary = [
    `${members.length} ${members.length > 1 ? "membres" : "membre"}`,
    open.length > 0 &&
      `${open.length} ${open.length > 1 ? "places ouvertes" : "place ouverte"}`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Section
      title="L'équipe"
      titleSize="lg"
      actions={
        <span className="text-body-md text-muted-foreground">{summary}</span>
      }
    >
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {shown.map((member) => (
          <li
            key={member.userId}
            className="flex min-h-32 flex-col items-center gap-0.5 rounded-xl border border-border bg-card px-3 pt-4 pb-3.5 text-center"
          >
            <Avatar
              name={member.user.displayName ?? member.user.username}
              src={member.user.avatar}
              size="xl"
              className="mb-2"
            />
            <span className="text-body-sm font-semibold leading-snug text-foreground">
              {member.user.displayName ?? member.user.username}
            </span>
            <span className="text-body-sm text-muted-foreground">
              {ROLE_LABEL[member.role].toLowerCase()}
            </span>
          </li>
        ))}
        {open.map((need) => (
          <li
            key={need.id}
            className="flex min-h-32 flex-col items-center gap-0.5 rounded-xl border-2 border-dashed border-input px-3 pt-4 pb-3.5 text-center"
          >
            <span
              aria-hidden
              className="mb-2 flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand"
            >
              <Plus className="size-5" />
            </span>
            <span className="text-body-sm font-medium leading-snug text-foreground">
              {need.label}
            </span>
            <span className="text-body-sm font-medium text-brand">
              On recherche
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
