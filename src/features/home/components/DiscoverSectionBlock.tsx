import { Link } from "react-router-dom";

import { Section } from "@shared/ui";
import { ProjectCard } from "@shared/components/projects";
import type { DiscoverSection } from "@/domain";
import { discoverSeeAllHref } from "../lib/searchHref";
import { SECTION_LABELS } from "../lib/sectionLabels";

/** Lien « Tout voir » commun aux en-têtes de section de Découvrir. */
export function SeeAllLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="shrink-0 rounded-sm border border-border bg-card px-2.5 py-1 text-body-sm font-medium text-foreground outline-none transition-colors duration-fast hover:border-input focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      Tout voir
    </Link>
  );
}

/**
 * Section de Découvrir (refonte) : une seule forme de carte partout, en
 * rangées de quatre. Le rythme vient de la page (« À la une » + « Pour toi »
 * en tête), pas de variantes de carte différentes par section.
 */
export function DiscoverSectionBlock({
  section,
}: {
  section: DiscoverSection;
}) {
  if (section.items.length === 0) return null;

  return (
    <Section
      title={SECTION_LABELS[section.id]}
      titleSize="lg"
      actions={<SeeAllLink to={discoverSeeAllHref(section.seeAll)} />}
    >
      <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {section.items.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </Section>
  );
}
