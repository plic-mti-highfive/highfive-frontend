import { useRef } from "react";
import { ImagePlus } from "lucide-react";

import { Button, Spinner } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { ACCEPTED_IMAGE_ATTRIBUTE } from "../../lib/imageCompression";

/**
 * Bouton qui ouvre le selecteur de fichiers (input cache, comme l'avatar de
 * profil). Remet l'input a zero apres chaque choix pour pouvoir
 * re-selectionner le meme fichier. `tile` : grande zone en pointilles, pour
 * un emplacement encore vide (banniere, galerie).
 */
export function ImageUploadButton({
  label,
  pending = false,
  disabled = false,
  multiple = false,
  appearance = "button",
  onFiles,
}: {
  label: string;
  pending?: boolean;
  disabled?: boolean;
  multiple?: boolean;
  appearance?: "button" | "tile";
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ATTRIBUTE}
        multiple={multiple}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
      {appearance === "tile" ? (
        <button
          type="button"
          disabled={disabled || pending}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex min-h-40 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input bg-muted px-4 text-body-md font-medium text-muted-foreground transition-colors duration-fast outline-none",
            "hover:border-foreground hover:text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-50",
          )}
        >
          {pending ? <Spinner size="sm" /> : <ImagePlus size={24} />}
          {pending ? "Envoi en cours…" : label}
        </button>
      ) : (
        <Button
          type="button"
          variant="outline"
          disabled={disabled || pending}
          onClick={() => inputRef.current?.click()}
        >
          {pending ? <Spinner size="sm" /> : <ImagePlus size={16} />}
          {pending ? "Envoi en cours…" : label}
        </Button>
      )}
    </>
  );
}
