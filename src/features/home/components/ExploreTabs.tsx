import { useState } from "react";

import type { DiscoverSection, DiscoverSectionId } from "@/domain";
import { ProjectCard } from "@shared/components/projects";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@shared/ui";
import { discoverSeeAllHref } from "../lib/searchHref";
import { SECTION_LABELS } from "../lib/sectionLabels";
import { SeeAllLink } from "./SeeAllLink";

/** Sections regroupées sous les onglets, dans cet ordre. */
const EXPLORE_SECTION_IDS: DiscoverSectionId[] = [
  "needs_help",
  "trending_highfives",
  "starting",
];

const ROW_SIZE = 4;

/**
 * Une rangée par onglet. Les projets absents de la mosaïque passent devant ;
 * ceux déjà montrés ne servent qu'à compléter la rangée (6 projets au plus
 * par section, cf. `/feed/discover`).
 */
function rowFor(section: DiscoverSection, shownIds: Set<string>) {
  const fresh = section.items.filter((project) => !shownIds.has(project.id));
  const seen = section.items.filter((project) => shownIds.has(project.id));
  return [...fresh, ...seen].slice(0, ROW_SIZE);
}

/**
 * Suite de Découvrir : un seul bloc à onglets au lieu d'une pile de
 * sections de même forme (« Cherchent du monde », « Aimés cette semaine »,
 * « Tout juste lancés »). Le lien « Tout voir » suit l'onglet actif.
 */
export function ExploreTabs({
  sections,
  shownIds,
}: {
  sections: DiscoverSection[];
  shownIds: Set<string>;
}) {
  const tabs = EXPLORE_SECTION_IDS.map((id) =>
    sections.find((section) => section.id === id),
  ).filter(
    (section): section is DiscoverSection =>
      Boolean(section) && section!.items.length > 0,
  );
  const [active, setActive] = useState<DiscoverSectionId | null>(null);
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];

  if (!current) return null;

  return (
    <Tabs
      value={current.id}
      onValueChange={(value) => setActive(value as DiscoverSectionId)}
      className="gap-4"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <TabsList className="flex-wrap gap-x-6 gap-y-1">
          {tabs.map((tab) => (
            <TabsTab
              key={tab.id}
              value={tab.id}
              className="py-1.5 text-heading-md font-semibold"
            >
              {SECTION_LABELS[tab.id]}
            </TabsTab>
          ))}
        </TabsList>
        <SeeAllLink to={discoverSeeAllHref(current.seeAll)} />
      </div>
      {tabs.map((tab) => (
        <TabsPanel key={tab.id} value={tab.id}>
          <div className="grid auto-rows-tile grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {rowFor(tab, shownIds).map((project) => (
              <ProjectCard key={project.id} project={project} variant="tile" />
            ))}
          </div>
        </TabsPanel>
      ))}
    </Tabs>
  );
}
