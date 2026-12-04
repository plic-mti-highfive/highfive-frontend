import type { ProjectSummary } from "@/domain";
import { ProjectCard } from "@shared/components/projects";
import { cn } from "@shared/lib/cn";
import { Section } from "@shared/ui";
import { MOSAIC_MAX, SPANS_AFTER_LEAD, type MosaicSpan } from "../lib/mosaic";

const SPAN_CLASS: Record<MosaicSpan, string> = {
  big: "sm:col-span-2 sm:row-span-2",
  wide: "sm:col-span-2",
  small: "",
};

function titleFor(hasMoment: boolean, hasForYou: boolean): string {
  if (hasMoment && hasForYou) return "À la une et pour toi";
  return hasMoment ? "À la une" : "Pour toi";
}

/**
 * Tête de Découvrir : le projet du moment en grande tuile, « Pour toi »
 * (ou, pour un visiteur, les plus aimés) autour, en mosaïque d'images et d'affiches. Sans projet du moment, le
 * premier projet de « Pour toi » prend la grande tuile.
 */
export function FeaturedMosaic({
  moment,
  companions,
  personalized,
  actions,
}: {
  moment?: ProjectSummary;
  /** Projets autour de la une : « Pour toi », sinon (visiteur) les plus aimés. */
  companions: ProjectSummary[];
  /** `companions` vient de « Pour toi ». */
  personalized: boolean;
  actions?: React.ReactNode;
}) {
  const projects = (moment ? [moment, ...companions] : companions).slice(
    0,
    MOSAIC_MAX,
  );
  if (projects.length === 0) return null;

  const [lead, ...rest] = projects;
  const spans = SPANS_AFTER_LEAD[rest.length];
  const leadOnly = rest.length === 0;

  return (
    <Section
      title={titleFor(Boolean(moment), personalized && companions.length > 0)}
      titleSize="lg"
      actions={actions}
    >
      <div className="grid auto-rows-tile grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ProjectCard
          project={lead}
          variant="tile"
          featured
          className={cn(SPAN_CLASS.big, leadOnly && "lg:col-span-4")}
        />
        {rest.map((project, index) => (
          <ProjectCard
            key={project.id}
            project={project}
            variant="tile"
            featured={spans[index] === "big"}
            className={SPAN_CLASS[spans[index]]}
          />
        ))}
      </div>
    </Section>
  );
}
