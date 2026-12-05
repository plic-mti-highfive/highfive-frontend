import type { TeamMember } from "@/api/memberships";

/** Nom affiche d'un membre : son nom, sinon son pseudo. */
export function memberName(member: TeamMember): string {
  return member.user.displayName ?? `@${member.user.username}`;
}
