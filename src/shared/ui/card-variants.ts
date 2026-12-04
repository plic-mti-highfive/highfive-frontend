import { cva } from "class-variance-authority";

// Cartes cliquables (projets, étapes, annonce épinglée) : au survol, un
// anneau dans l'accent posé par `data-accent` / `data-accent-custom` (repli :
// couleur des contours), sans déplacement. Au clavier, un contour d'encre
// épais et décollé (`outline`, indépendant de l'anneau de survol, qui ne
// peut donc pas le masquer quand la souris est sur la carte), que le focus
// soit sur la carte ou sur son lien (`has-[:focus-visible]`) :
// le lien plein cadre est rogné par `overflow-hidden`, son propre anneau ne
// se verrait pas. `--shadow-lift` ne sert pas ici : son anneau
// `var(--card-accent)` est résolu sur :root, donc jamais teinté.
const RING_ON_HOVER_AND_FOCUS =
  "shadow-media ring-offset-2 ring-offset-background transition-shadow duration-base hover:ring-2 hover:ring-[var(--accent-base,var(--input))] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-ring";

// `isolate` (V2, retour util. 1) : force un nouveau contexte d'empilement sur
// la carte elle-meme. Sans ca, un descendant positionne avec un z-index
// "eleve" pour rester cliquable au-dessus du lien overlay de la carte
// se compare aux autres elements du DOCUMENT entier des lors que la carte
// n'a pas de z-index propre (position:relative + z-index:auto ne cree pas de
// contexte d'empilement) : son z-index local pouvait alors depasser
// l'en-tete/la barre de themes collants (z-sticky=20) pendant le defilement.
// `isolate` borne tous les z-index internes a l'interieur de la carte, qui
// reste elle-meme un bloc normal dans le flux d'empilement de la page.
export const cardVariants = cva("isolate rounded-lg text-card-foreground", {
  variants: {
    variant: {
      flat: "border border-border bg-card",
      interactive: `cursor-pointer border border-border bg-card ${RING_ON_HOVER_AND_FOCUS}`,
      /** Carte remplie par une image ou un aplat (`ProjectCard`). */
      media: `relative overflow-hidden bg-muted ${RING_ON_HOVER_AND_FOCUS}`,
    },
  },
  defaultVariants: {
    variant: "flat",
  },
});
