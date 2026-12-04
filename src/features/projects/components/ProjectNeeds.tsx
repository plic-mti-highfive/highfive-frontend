import { Avatar, Section, cardVariants } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import type { TeamMember } from "@/api/memberships";
import { getTagById, type Need } from "@/domain";
import { ROLE_LABEL } from "../lib/labels";

const MAX_MEMBERS = 9;

/** « On recherche » : les besoins ouverts en cartes. Rien s'il n'y en a pas. */
export function OpenNeeds({ needs }: { needs: Need[] }) {
  const open = needs.filter((need) => !need.fulfilled);
  if (open.length === 0) return null;
  return (
    <Section title="On recherche" titleSize="lg" count={open.length}>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {open.map((need) => {
          const tag = need.tagId ? getTagById(need.tagId) : undefined;
          return (
            <li
              key={need.id}
              className={cn(
                cardVariants(),
                "flex items-center gap-3 px-4 py-3.5 shadow-media",
              )}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-xs bg-brand"
              />
              <span className="min-w-0">
                <span className="block text-body-md font-semibold text-foreground">
                  {need.label}
                </span>
                {tag && (
                  <span className="block text-body-sm text-muted-foreground">
                    {tag.label}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/**
 * « On recherche » puis « L'équipe » : les profils recherchés en cartes
 * (pastille rose, thème du besoin), l'équipe en petites cartes (avatar, nom,
 * rôle). Mêmes cartes papier que le reste du site. Les besoins pourvus ne
 * sont pas répétés (le membre est déjà dans l'équipe).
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

  return (
    <div className="flex flex-col gap-12">
      <OpenNeeds needs={needs} />

      {members.length > 0 && (
        <Section title="L'équipe" titleSize="lg" count={members.length}>
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((member) => {
              const name = member.user.displayName ?? member.user.username;
              return (
                <li
                  key={member.userId}
                  className={cn(
                    cardVariants(),
                    "flex items-center gap-3 px-3.5 py-3 shadow-media",
                  )}
                >
                  <Avatar name={name} src={member.user.avatar} size="lg" />
                  <span className="min-w-0">
                    <span className="block truncate text-body-md font-semibold text-foreground">
                      {name}
                    </span>
                    <span className="block text-body-sm text-muted-foreground">
                      {ROLE_LABEL[member.role].toLowerCase()}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </div>
  );
}
