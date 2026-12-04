import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ConversationSummary } from "@/domain";
import { Button, EmptyState, Input } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { ConversationListItem } from "./ConversationListItem";
import { getConversationDisplay } from "../lib/conversationDisplay";

export interface ConversationListProps {
  conversations: ConversationSummary[];
  currentUserId: string;
  selectedConversationId?: string;
  onSelect: (conversationId: string) => void;
  onCreate: () => void;
}

/**
 * Liste des conversations avec recherche locale et onglet "Demandes"
 * (R-MSG7) : une conversation directe sans reponse du destinataire arrive a
 * part plutot que noyee dans les discussions actives.
 */
export function ConversationList({
  conversations,
  currentUserId,
  selectedConversationId,
  onSelect,
  onCreate,
}: ConversationListProps) {
  const [query, setQuery] = useState("");
  // Ouvre l'onglet de la conversation affichee (une demande ouverte par lien).
  const [box, setBox] = useState<"discussions" | "requests">(() =>
    conversations.some(
      (c) => c.id === selectedConversationId && c.isMessageRequest,
    )
      ? "requests"
      : "discussions",
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conversation) => {
      const { title } = getConversationDisplay(conversation, currentUserId);
      return title.toLowerCase().includes(q);
    });
  }, [conversations, currentUserId, query]);

  const requestCount = conversations.filter((c) => c.isMessageRequest).length;
  const activeBox = requestCount > 0 ? box : "discussions";
  const shown = filtered.filter(
    (c) => c.isMessageRequest === (activeBox === "requests"),
  );

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-heading-md font-semibold tracking-tight text-foreground">
            Messages
          </h1>
          <Button variant="outline" size="sm" onClick={onCreate}>
            Nouvelle conversation
          </Button>
        </div>
        {requestCount > 0 && (
          <div
            role="group"
            aria-label="Boîte de réception"
            className="flex rounded-full bg-muted p-0.5"
          >
            {(
              [
                ["discussions", "Discussions"],
                ["requests", "Demandes"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={activeBox === key}
                onClick={() => setBox(key)}
                className={cn(
                  "flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full text-body-sm font-semibold transition-colors duration-fast outline-none focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  activeBox === key
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
                {key === "requests" && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-label font-bold text-brand-foreground">
                    {requestCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une conversation"
            className="h-10 pl-8"
            aria-label="Rechercher une conversation"
          />
        </div>
      </div>

      <div className="min-w-0 flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Aucune conversation pour l'instant"
            description="Lance une discussion avec quelqu'un que tu as croisé sur un projet."
            action={
              <button
                type="button"
                onClick={onCreate}
                className="text-body-md font-semibold text-foreground underline-offset-2 hover:underline"
              >
                Nouvelle conversation
              </button>
            }
          />
        ) : shown.length === 0 ? (
          <EmptyState
            title="Aucune conversation trouvée"
            description={
              query.trim()
                ? `Aucun résultat pour « ${query} ».`
                : "Rien dans cet onglet pour l'instant."
            }
          />
        ) : (
          <div className="flex flex-col gap-0.5 p-2">
            {shown.map((conversation) => (
              <ConversationListItem
                key={conversation.id}
                conversation={conversation}
                currentUserId={currentUserId}
                active={conversation.id === selectedConversationId}
                onSelect={() => onSelect(conversation.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
