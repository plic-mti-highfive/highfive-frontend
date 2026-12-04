import { useNavigate } from "react-router-dom";

import { Button, Section } from "@shared/ui";
import { ProjectCard } from "@shared/components/projects";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { useDiscoverFeed } from "@/api/queries/search";
import { SECTION_LABELS } from "@features/home/lib/sectionLabels";
import { SiteHeader } from "../layouts/SiteHeader";

/**
 * Page introuvable (route `*`) : « 404! » au format du logotype, puis les
 * projets qui cherchent du monde pour ne pas laisser l'écran sans suite.
 * Montée hors coquille site (elle sert autant sous `/lab` que sous une route
 * classique), mais avec l'en-tête commun. Vocabulaire doc 17 : tutoiement,
 * casse de phrase.
 */
export default function NotFoundPage() {
  const navigate = useNavigate();
  useDocumentTitle("Page introuvable");
  const feed = useDiscoverFeed();
  const projects =
    feed.data?.sections
      .find((section) => section.id === "needs_help")
      ?.items.slice(0, 4) ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-content flex-1 px-8 pb-20">
        <section className="flex flex-col items-center gap-2 pt-20 pb-16 text-center">
          <p className="font-display text-display-hero italic text-foreground">
            404<span className="text-rose">!</span>
          </p>
          <h1 className="mt-4 text-display-lg font-semibold tracking-tight text-foreground">
            Cette page n'existe pas
          </h1>
          <p className="text-body-lg text-muted-foreground">
            Elle a peut-être été déplacée ou supprimée.
          </p>
          <Button
            variant="brand"
            size="lg"
            className="mt-6"
            onClick={() => navigate("/")}
          >
            Retour à Découvrir
          </Button>
        </section>
        {projects.length > 0 && (
          <Section title={SECTION_LABELS.needs_help} titleSize="lg">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </Section>
        )}
      </main>
    </div>
  );
}
