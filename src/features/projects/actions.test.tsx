// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/mocks/db";
import { loginAs, setupMswServer } from "@/test/msw";
import { LocationProbe, renderWithProviders } from "@/test/render";
import { CommentsSection } from "./components/CommentsSection";
import { DeleteProjectSection } from "./components/DeleteProjectSection";
import { ProjectClosingSection } from "./components/ProjectClosingSection";
import { ProjectLayout } from "./components/ProjectLayout";
import { ProjectTeamPage } from "./pages/ProjectTeamPage";

setupMswServer();

const FRESQUE = "fresque-murale-collaborative";

function findProject(slug: string) {
  return getDb().projects.findOne((p) => p.slug === slug);
}

function alexId() {
  return getDb().users.findOne((u) => u.username === "alex.rivera")!.id;
}

function renderFiche(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/projets/:slug" element={<ProjectLayout />}>
        <Route index element={null} />
        <Route path="equipe" element={<ProjectTeamPage />} />
      </Route>
    </Routes>,
    { route },
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("brouillon", () => {
  it("le porteur le publie depuis la fiche", async () => {
    await loginAs("alex.rivera@example.com");
    getDb().projects.update((p) => p.slug === FRESQUE, { state: "draft" });
    const user = userEvent.setup();
    renderFiche(`/projets/${FRESQUE}`);

    await user.click(
      await screen.findByRole("button", { name: "Publier le projet" }),
    );

    await waitFor(() => expect(findProject(FRESQUE)?.state).toBe("active"));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Publier le projet" }),
      ).toBeNull(),
    );
  });
});

describe("terminer et archiver", () => {
  it.each([
    ["Terminer le projet", "Terminer", "done", "Rouvrir le projet"],
    ["Archiver le projet", "Archiver", "archived", "Réactiver le projet"],
  ])(
    "%s après confirmation, puis revenir en arrière",
    async (open, confirm, state, back) => {
      await loginAs("alex.rivera@example.com");
      const user = userEvent.setup();
      const closing = renderWithProviders(
        <ProjectClosingSection
          slug={FRESQUE}
          state="active"
          canComplete
          canArchive
          onDone={() => {}}
        />,
      );

      await user.click(screen.getByRole("button", { name: open }));
      await user.click(await screen.findByRole("button", { name: confirm }));
      await waitFor(() => expect(findProject(FRESQUE)?.state).toBe(state));
      closing.unmount();

      renderFiche(`/projets/${FRESQUE}`);
      await user.click(await screen.findByRole("button", { name: back }));
      await waitFor(() => expect(findProject(FRESQUE)?.state).toBe("active"));
    },
  );

  it("un co-porteur peut terminer, pas archiver", () => {
    renderWithProviders(
      <ProjectClosingSection
        slug={FRESQUE}
        state="active"
        canComplete
        canArchive={false}
        onDone={() => {}}
      />,
    );
    screen.getByRole("button", { name: "Terminer le projet" });
    expect(
      screen.queryByRole("button", { name: "Archiver le projet" }),
    ).toBeNull();
  });
});

describe("quitter un projet", () => {
  it("un membre quitte l'équipe après confirmation", async () => {
    await loginAs("alex.rivera@example.com");
    const me = alexId();
    const membership = getDb().memberships.findOne(
      (m) => m.userId === me && m.role !== "owner",
    )!;
    const project = getDb().projects.findOne(
      (p) => p.id === membership.projectId,
    )!;
    const user = userEvent.setup();
    renderFiche(`/projets/${project.slug}/equipe`);

    await user.click(
      await screen.findByRole("button", {
        name: "Actions sur @alex.rivera",
      }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Quitter le projet" }),
    );
    await user.click(await screen.findByRole("button", { name: "Quitter" }));

    await waitFor(() =>
      expect(
        getDb().memberships.findOne(
          (m) => m.userId === me && m.projectId === project.id,
        ),
      ).toBeUndefined(),
    );
  });

  it("le porteur ne se voit pas proposer de quitter", async () => {
    await loginAs("alex.rivera@example.com");
    const user = userEvent.setup();
    renderFiche(`/projets/${FRESQUE}/equipe`);

    await user.click(
      await screen.findByRole("button", {
        name: "Actions sur @alex.rivera",
      }),
    );
    await screen.findByRole("menuitem", { name: "Voir le profil" });
    expect(
      screen.queryByRole("menuitem", { name: "Quitter le projet" }),
    ).toBeNull();
  });
});

describe("supprimer un projet", () => {
  it("exige le titre exact puis revient à l'accueil", async () => {
    await loginAs("alex.rivera@example.com");
    const title = findProject(FRESQUE)!.title;
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <LocationProbe />
        <DeleteProjectSection slug={FRESQUE} title={title} />
      </>,
      { route: `/projets/${FRESQUE}/modifier` },
    );

    await user.click(
      screen.getByRole("button", { name: "Supprimer le projet" }),
    );
    const confirm = await screen.findByRole("button", {
      name: "Supprimer définitivement",
    });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);

    await user.type(screen.getByLabelText("Titre du projet"), title);
    await user.click(confirm);

    await waitFor(() =>
      expect(screen.getByTestId("location").textContent).toBe("/"),
    );
    expect(findProject(FRESQUE)).toBeUndefined();
  });
});

describe("publier un commentaire", () => {
  it("amène au commentaire publié", async () => {
    await loginAs("alex.rivera@example.com");
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled(this.textContent);
    };
    const user = userEvent.setup();
    renderWithProviders(
      <CommentsSection slug={FRESQUE} isAuthenticated canModerate={false} />,
    );

    await user.type(
      screen.getByLabelText("Écrire un commentaire"),
      "Je viens samedi.",
    );
    await user.click(screen.getByRole("button", { name: "Publier" }));

    await waitFor(() =>
      expect(scrolled).toHaveBeenCalledWith(
        expect.stringContaining("Je viens samedi."),
      ),
    );
  });
});
