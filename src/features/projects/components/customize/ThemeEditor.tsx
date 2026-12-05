import type { CSSProperties } from "react";

import { Button } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { deriveProjectTheme } from "@shared/lib/projectTheme";
import {
  DEFAULT_PROJECT_THEME,
  matchPreset,
  PROJECT_THEME_PRESETS,
} from "@shared/lib/projectThemePresets";
import type { ProjectTheme } from "@/domain";
import { ColorField } from "./ColorField";

/**
 * Couleurs de la fiche, optionnelles : sans palette, la fiche suit le theme
 * clair/sombre du site. Une palette (un preset, puis des ajustements) s'impose
 * a toute la fiche pour tous les visiteurs. Quatre couleurs seulement ; le
 * reste est derive, et le texte est corrige s'il manque de contraste
 * (`deriveProjectTheme`), l'editeur le signale. Les palettes sont des fiches
 * en miniature ; `onPreview` essaie une palette au survol (ou au focus) sans
 * la choisir, `null` rend la main a la palette choisie.
 */
export function ThemeEditor({
  value,
  onChange,
  onPreview,
}: {
  value: ProjectTheme | undefined;
  onChange: (theme: ProjectTheme | undefined) => void;
  /** Essai d'une palette au survol : `undefined` = thème du site, `null` = fin de l'essai. */
  onPreview?: (theme: ProjectTheme | undefined | null) => void;
}) {
  const activePreset = matchPreset(value);
  const adjusted = value ? deriveProjectTheme(value).adjusted : false;

  function setColor(key: keyof ProjectTheme, color: string) {
    onChange({ ...(value ?? DEFAULT_PROJECT_THEME), [key]: color });
  }

  return (
    <div className="flex flex-col gap-8">
      <div
        role="group"
        aria-label="Palettes"
        className="flex flex-col gap-1"
        onMouseLeave={() => onPreview?.(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            onPreview?.(null);
          }
        }}
      >
        <PaletteButton
          label="Par défaut"
          hint="Suit le thème du visiteur"
          selected={value === undefined}
          onSelect={() => onChange(undefined)}
          onPreview={() => onPreview?.(undefined)}
        />
        {PROJECT_THEME_PRESETS.map((preset) => (
          <PaletteButton
            key={preset.id}
            label={preset.label}
            theme={preset.theme}
            selected={activePreset === preset.id}
            onSelect={() => onChange(preset.theme)}
            onPreview={() => onPreview?.(preset.theme)}
          />
        ))}
        {value && !activePreset && (
          <PaletteButton
            label="Personnalisée"
            theme={value}
            selected
            onSelect={() => {}}
            onPreview={() => onPreview?.(null)}
          />
        )}
      </div>

      {value && (
        <div className="flex flex-col gap-4" data-testid="theme-colors">
          <h3 className="text-body-md font-semibold text-foreground">
            {activePreset ? "Couleurs de la palette" : "Palette personnalisée"}
          </h3>
          <ColorField
            label="Fond de la page"
            hint="Derrière toute la fiche."
            value={value.background}
            onChange={(color) => setColor("background", color)}
          />
          <ColorField
            label="Fond des blocs"
            hint="Commentaires, équipe, cartes."
            value={value.panel}
            onChange={(color) => setColor("panel", color)}
          />
          <ColorField
            label="Texte"
            hint="Titres et paragraphes."
            value={value.text}
            onChange={(color) => setColor("text", color)}
          />
          <ColorField
            label="Accent"
            hint="Liens, boutons, onglet actif."
            value={value.accent}
            onChange={(color) => setColor("accent", color)}
          />
          {adjusted && (
            <p role="status" className="text-body-sm text-muted-foreground">
              Le texte a été ajusté automatiquement pour rester lisible sur ces
              fonds.
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => onChange(undefined)}
          >
            Revenir au thème du site
          </Button>
        </div>
      )}
    </div>
  );
}

function swatchStyle(theme: ProjectTheme): CSSProperties {
  return {
    "--sw-bg": theme.background,
    "--sw-panel": theme.panel,
    "--sw-text": theme.text,
    "--sw-accent": theme.accent,
  } as CSSProperties;
}

/**
 * Palette en fiche miniature (fond, bloc avec titre et ligne de texte, bouton
 * d'accent), nommee en texte. « Par defaut » coupe la miniature en clair et
 * sombre : elle suit le theme du visiteur.
 */
function PaletteButton({
  label,
  hint,
  theme,
  selected,
  onSelect,
  onPreview,
}: {
  label: string;
  hint?: string;
  theme?: ProjectTheme;
  selected: boolean;
  onSelect: () => void;
  onPreview: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      onMouseEnter={onPreview}
      onFocus={onPreview}
      className={cn(
        "flex cursor-pointer items-center gap-3.5 rounded-lg p-1.5 text-left text-body-md font-medium text-foreground transition-colors duration-fast outline-none hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring",
        selected && "bg-muted font-semibold",
      )}
    >
      <span
        aria-hidden="true"
        style={theme ? swatchStyle(theme) : undefined}
        className={cn(
          "flex h-16 w-24 shrink-0 flex-col gap-1.5 overflow-hidden rounded-md p-2 ring-1 ring-border ring-inset",
          theme
            ? "bg-[var(--sw-bg)]"
            : "bg-[linear-gradient(120deg,var(--color-background)_50%,var(--color-foreground)_50%)]",
          selected && "ring-2 ring-foreground",
        )}
      >
        {theme ? (
          <>
            <span className="h-1.5 w-3/4 rounded-pill bg-[var(--sw-text)]" />
            <span className="flex flex-1 items-end rounded-sm bg-[var(--sw-panel)] p-1.5">
              <span className="h-2 w-8 rounded-pill bg-[var(--sw-accent)]" />
            </span>
          </>
        ) : (
          <span className="mt-auto h-2 w-8 rounded-pill bg-brand" />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        {label}
        {hint && (
          <span
            aria-hidden="true"
            className="text-body-sm font-normal text-muted-foreground"
          >
            {hint}
          </span>
        )}
      </span>
    </button>
  );
}
