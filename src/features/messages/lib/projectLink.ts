import { slugSchema } from "@/domain";

/** R-MSG4 : slug du premier lien vers une fiche de cette instance, s'il y en a un. */
export function findProjectSlug(body: string): string | undefined {
  const prefix = `${window.location.origin}/projets/`;
  for (const word of body.split(/\s+/)) {
    const start = word.indexOf(prefix);
    if (start === -1) continue;
    const [segment] = word.slice(start + prefix.length).split(/[/?#]/);
    const slug = slugSchema.safeParse(segment.replace(/[.,;:!)\]»"']+$/, ""));
    if (slug.success && slug.data !== "nouveau") return slug.data;
  }
  return undefined;
}
