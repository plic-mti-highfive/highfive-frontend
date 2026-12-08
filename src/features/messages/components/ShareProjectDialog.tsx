import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { UserSummary } from "@/domain";
import { ApiError } from "@/api/client";
import { useShareProject } from "@/api/queries/conversations";
import {
  Button,
  Dialog,
  DialogFooter,
  DialogPopup,
  DialogTitle,
  Field,
  Textarea,
} from "@shared/ui";
import { PeoplePicker } from "./PeoplePicker";

const DEFAULT_MESSAGE = "Je te partage cette fiche.";

/** R-MSG4 : envoie une fiche à une personne, puis ouvre la conversation. */
export function ShareProjectDialog({
  open,
  onOpenChange,
  projectId,
  currentUserId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  currentUserId: string;
}) {
  const navigate = useNavigate();
  const [recipient, setRecipient] = useState<UserSummary>();
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const share = useShareProject();
  const canSend = Boolean(recipient && message.trim()) && !share.isPending;

  function handleOpenChange(next: boolean) {
    if (!next) {
      setRecipient(undefined);
      setMessage(DEFAULT_MESSAGE);
      share.reset();
    }
    onOpenChange(next);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!recipient || !canSend) return;
    share.mutate(
      { recipientId: recipient.id, message: message.trim(), projectId },
      {
        onSuccess: (conversation) => {
          handleOpenChange(false);
          navigate(`/messages/${conversation.id}`);
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPopup>
        <DialogTitle>Envoyer la fiche</DialogTitle>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <Field label="À">
            <PeoplePicker
              selected={recipient ? [recipient] : []}
              onChange={(next) => setRecipient(next.at(-1))}
              excludeIds={[currentUserId]}
            />
          </Field>

          <Field label="Message">
            <Textarea
              value={message}
              maxLength={4000}
              rows={3}
              onChange={(event) => setMessage(event.target.value)}
            />
          </Field>

          {share.error && (
            <p role="alert" className="text-body-sm text-destructive">
              {share.error instanceof ApiError
                ? share.error.message
                : "La fiche n'a pas pu être envoyée."}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={!canSend}>
              {share.isPending ? "Envoi…" : "Envoyer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
