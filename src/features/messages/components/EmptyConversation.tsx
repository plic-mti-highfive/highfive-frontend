import { MessageSquare } from "lucide-react";
import { Button, EmptyState } from "@shared/ui";

export function EmptyConversation({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex h-full min-w-0 flex-1 items-center justify-center">
      <EmptyState
        icon={MessageSquare}
        title="Pas de conversation sélectionnée"
        description="Choisis une conversation dans la liste ou lance-en une nouvelle."
        action={
          <Button variant="outline" onClick={onCreate}>
            Nouvelle conversation
          </Button>
        }
      />
    </div>
  );
}
