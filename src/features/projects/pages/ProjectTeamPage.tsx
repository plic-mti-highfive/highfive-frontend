import { useOutletContext } from "react-router-dom";

import {
  EmptyState,
  ErrorState,
  Section,
  Skeleton,
  cardVariants,
} from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import {
  useAcceptJoinRequest,
  useBlockMember,
  useJoinRequests,
  useLeaveProject,
  useRejectJoinRequest,
  useRemoveMember,
  useUpdateMemberRole,
} from "@/api/queries/memberships";
import type { TeamMember } from "@/api/memberships";
import type { MembershipRole } from "@/domain";
import type { ProjectOutletContext } from "../components/ProjectLayout";
import { JoinRequestCard } from "../components/JoinRequestCard";
import { OpenNeeds } from "../components/ProjectNeeds";
import {
  TeamMemberRow,
  type TeamMemberActions,
} from "../components/TeamMemberRow";
import { ROLE_LABEL } from "../lib/labels";

const ROLE_ORDER: MembershipRole[] = [
  "owner",
  "co_owner",
  "member",
  "observer",
];

const ROLE_LABEL_PLURAL: Record<MembershipRole, string> = {
  owner: "Porteur",
  co_owner: "Co-porteurs",
  member: "Membres",
  observer: "Observateurs",
};

/**
 * Onglet Équipe (`/projets/:slug/equipe`) : membres groupés par rôle, chacun
 * avec son menu d'actions (profil, message, gestion selon les droits), et
 * demandes en attente avec accepter/refuser pour porteur+ (R-IMP2 : la file
 * de demandes n'est ni chargée ni affichée pour qui n'a pas ce droit —
 * `useJoinRequests` reste `enabled` par sa garde interne, la section entière
 * est simplement absente ici).
 */
export function ProjectTeamPage() {
  const { project, members, capabilities } =
    useOutletContext<ProjectOutletContext>();
  const { user: currentUser } = useCurrentUser();

  const joinRequestsQuery = useJoinRequests(
    capabilities.canManageTeam ? project.slug : "",
  );
  const acceptRequest = useAcceptJoinRequest(project.slug);
  const rejectRequest = useRejectJoinRequest(project.slug);
  const updateRole = useUpdateMemberRole(project.slug);
  const removeMember = useRemoveMember(project.slug);
  const blockMember = useBlockMember(project.slug);
  const leaveProject = useLeaveProject(project.slug);

  const grouped = ROLE_ORDER.map((role) => ({
    role,
    members: members.filter((member) => member.role === role),
  })).filter((group) => group.members.length > 0);

  const pendingRequests = (joinRequestsQuery.data ?? []).filter(
    (request) => request.status === "pending",
  );

  const isOwner = capabilities.role === "owner";

  function actionsFor(member: TeamMember): TeamMemberActions {
    const isSelf = member.userId === currentUser?.id;
    // Le porteur n'est ni exclu ni bloqué (R-M1) ; le co-porteur ne gère pas
    // ses pairs, seul le porteur le fait (doc 05 §3.2).
    const canManage =
      capabilities.canManageTeam &&
      !isSelf &&
      member.role !== "owner" &&
      (isOwner || member.role !== "co_owner");

    return {
      canMessage: Boolean(currentUser) && !isSelf,
      onChangeRole:
        isOwner && !isSelf && member.role !== "owner"
          ? (role) => updateRole.mutate({ userId: member.userId, role })
          : undefined,
      onRemove: canManage
        ? () => removeMember.mutate(member.userId)
        : undefined,
      onBlock: canManage ? () => blockMember.mutate(member.userId) : undefined,
      onLeave:
        isSelf && member.role !== "owner"
          ? () => leaveProject.mutate()
          : undefined,
    };
  }

  return (
    <div className="flex flex-col gap-12 pt-4">
      {capabilities.canManageTeam && (
        <Section
          title="Demandes"
          titleSize="lg"
          actions={
            pendingRequests.length > 0 ? (
              <span
                aria-label={`${pendingRequests.length} demande${pendingRequests.length > 1 ? "s" : ""} en attente`}
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-label text-brand-foreground tabular-nums"
              >
                {pendingRequests.length}
              </span>
            ) : undefined
          }
        >
          {joinRequestsQuery.isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : joinRequestsQuery.error ? (
            <ErrorState
              message="Les demandes n'ont pas pu être chargées."
              onRetry={() => joinRequestsQuery.refetch()}
            />
          ) : pendingRequests.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Aucune demande en attente.
            </p>
          ) : (
            <ul
              className={cn(
                cardVariants(),
                "flex flex-col divide-y divide-border overflow-hidden shadow-media",
              )}
            >
              {pendingRequests.map((request) => (
                <JoinRequestCard
                  key={request.id}
                  request={request}
                  disabled={acceptRequest.isPending || rejectRequest.isPending}
                  onAccept={() => acceptRequest.mutate(request.id)}
                  onReject={() => rejectRequest.mutate(request.id)}
                />
              ))}
            </ul>
          )}
        </Section>
      )}

      <Section title="L'équipe" titleSize="lg" count={members.length}>
        {grouped.length === 0 ? (
          <EmptyState title="Aucun membre pour l'instant." />
        ) : (
          <div className="flex flex-col gap-7">
            {grouped.map((group) => (
              <div key={group.role} className="flex flex-col gap-2">
                <h3 className="text-body-sm font-semibold text-muted-foreground">
                  {group.members.length > 1
                    ? ROLE_LABEL_PLURAL[group.role]
                    : ROLE_LABEL[group.role]}{" "}
                  · {group.members.length}
                </h3>
                <ul
                  className={cn(
                    cardVariants(),
                    "flex flex-col divide-y divide-border shadow-media",
                  )}
                >
                  {group.members.map((member) => (
                    <TeamMemberRow
                      key={member.userId}
                      member={member}
                      actions={actionsFor(member)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>

      <OpenNeeds needs={project.needs} />
    </div>
  );
}
