import { Flag, FolderOpen, BarChart3, Users } from "lucide-react";

import { Tabs, TabsList, TabsPanel, TabsTab, sideTabClass } from "@shared/ui";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { AccountsSection } from "../components/AccountsSection";
import { ModerationSection } from "../components/ModerationSection";
import { ProjectsSection } from "../components/ProjectsSection";
import { StatisticsSection } from "../components/StatisticsSection";

/**
 * Administration (doc 03 : jamais "dashboard"). Onglets locaux plutôt que
 * des routes : la liste des routes v2 figées (CONVENTIONS.md V2-9) ne
 * retient qu'une seule entrée, `/admin` — pas de sous-routes par section.
 */
export function AdminDashboardPage() {
  useDocumentTitle("Administration");
  const sideTab = sideTabClass;

  return (
    <main className="bg-background">
      <div className="mx-auto max-w-content px-8 pt-10">
        <Tabs
          defaultValue="moderation"
          orientation="vertical"
          className="grid grid-cols-1 gap-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-12"
        >
          <div className="md:sticky md:top-24 md:self-start">
            <p className="px-3 pb-2 text-body-sm font-semibold text-muted-foreground">
              Administration
            </p>
            <TabsList className="flex w-full flex-col items-stretch gap-0.5">
              <TabsTab value="moderation" className={sideTab}>
                <Flag size={16} aria-hidden />
                Modération
              </TabsTab>
              <TabsTab value="comptes" className={sideTab}>
                <Users size={16} aria-hidden />
                Comptes
              </TabsTab>
              <TabsTab value="projets" className={sideTab}>
                <FolderOpen size={16} aria-hidden />
                Projets
              </TabsTab>
              <TabsTab value="statistiques" className={sideTab}>
                <BarChart3 size={16} aria-hidden />
                Statistiques
              </TabsTab>
            </TabsList>
          </div>
          <div className="min-w-0">
            <TabsPanel value="moderation">
              <h1 className="mb-6 text-display-lg font-semibold tracking-tight text-foreground">
                Modération
              </h1>
              <ModerationSection />
            </TabsPanel>
            <TabsPanel value="comptes">
              <h1 className="mb-6 text-display-lg font-semibold tracking-tight text-foreground">
                Comptes
              </h1>
              <AccountsSection />
            </TabsPanel>
            <TabsPanel value="projets">
              <h1 className="mb-6 text-display-lg font-semibold tracking-tight text-foreground">
                Projets
              </h1>
              <ProjectsSection />
            </TabsPanel>
            <TabsPanel value="statistiques">
              <h1 className="mb-6 text-display-lg font-semibold tracking-tight text-foreground">
                Statistiques
              </h1>
              <StatisticsSection />
            </TabsPanel>
          </div>
        </Tabs>
      </div>
    </main>
  );
}
