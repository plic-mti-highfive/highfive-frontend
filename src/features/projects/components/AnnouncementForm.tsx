import { useId, useState } from "react";

import { Button, Checkbox } from "@shared/ui";
import type { AnnouncementCreateInput } from "@/domain";

/**
 * Bloc "Écrire une annonce" (doc 13 E-11 ; refonte : titre et message sans
 * cadre de champ, options et publication dans le pied), reserve porteur/co-porteur
 * (R-A1, verifie par l'appelant). La phrase de portee reprend le nombre
 * de membres — le nombre de highfivers n'est pas expose par ce composant
 * (pas de requete supplementaire pour un texte secondaire).
 */
export function AnnouncementForm({
  membersCount,
  onSubmit,
  isSubmitting,
}: {
  membersCount: number;
  onSubmit: (input: AnnouncementCreateInput) => void;
  isSubmitting: boolean;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const titleId = useId();
  const bodyId = useId();
  const pinId = useId();

  const canSubmit = title.trim().length >= 3 && body.trim().length > 0;

  function handleSubmit() {
    if (!canSubmit) return;
    onSubmit({ title: title.trim(), body: body.trim(), pinned });
    setTitle("");
    setBody("");
    setPinned(false);
  }

  return (
    <form
      className="rounded-xl border border-border bg-card"
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
    >
      <div className="flex flex-col gap-2 px-5 pt-5 pb-1">
        <label htmlFor={titleId} className="sr-only">
          Titre
        </label>
        <input
          id={titleId}
          value={title}
          maxLength={80}
          required
          placeholder="Titre de l'annonce"
          onChange={(event) => setTitle(event.target.value)}
          className="w-full bg-transparent text-heading-md font-semibold text-foreground outline-none placeholder:text-subtle-foreground"
        />
        <label htmlFor={bodyId} className="sr-only">
          Message
        </label>
        <textarea
          id={bodyId}
          value={body}
          maxLength={2000}
          rows={3}
          required
          placeholder="Ce que l'équipe et les curieux doivent savoir…"
          onChange={(event) => setBody(event.target.value)}
          className="min-h-20 w-full resize-none bg-transparent text-body-md leading-relaxed text-foreground outline-none placeholder:text-subtle-foreground"
        />
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t border-border px-5 py-3">
        <label
          htmlFor={pinId}
          className="flex items-center gap-2 text-body-sm text-foreground"
        >
          <Checkbox id={pinId} checked={pinned} onCheckedChange={setPinned} />
          Épingler en tête de la fiche
        </label>
        <p className="ml-auto text-body-sm text-muted-foreground">
          Les {membersCount} membres recevront une notification.
        </p>
        <Button
          type="submit"
          variant="brand"
          disabled={!canSubmit || isSubmitting}
        >
          Publier l'annonce
        </Button>
      </div>
    </form>
  );
}
