// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { demoDataset } from "@/mocks/data";
import { getDb } from "@/mocks/db";
import { loginAs, setupMswServer } from "@/test/msw";
import { renderRoutes } from "@/test/render";
import { ProjectHeader } from "./ProjectHeader";

setupMswServer();

const project = demoDataset.projects.find((p) => p.visibility === "public")!;

function renderHeader() {
  renderRoutes(
    {
      "/fiche": (
        <ProjectHeader
          project={project}
          isAuthenticated
          isMember={false}
          canEdit={false}
          highfiveGiven={false}
        />
      ),
      "/messages/:conversationId": <p>Conversation</p>,
    },
    "/fiche",
  );
}

describe("partage de la fiche", () => {
  it("copie le lien depuis le menu", async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(screen.getByRole("button", { name: "Partager" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Copier le lien" }),
    );
    expect(await screen.findByText("Lien copié")).toBeTruthy();
    expect(await navigator.clipboard.readText()).toBe(window.location.href);
  });

  it("envoie la fiche à une personne", async () => {
    const alex = demoDataset.users.find((u) => u.username === "alex.rivera")!;
    const sophie = demoDataset.users.find((u) =>
      u.username.startsWith("sophie"),
    )!;
    await loginAs(alex.email);
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Partager" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Envoyer à quelqu'un" }),
    );
    await user.type(
      await screen.findByLabelText("Chercher une personne"),
      sophie.username,
    );
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(sophie.displayName ?? sophie.username),
      }),
    );
    await user.click(screen.getByRole("button", { name: "Envoyer" }));

    expect(await screen.findByText("Conversation")).toBeTruthy();
    await waitFor(() =>
      expect(
        getDb()
          .messages.all()
          .some(
            (m) =>
              m.authorId === alex.id &&
              m.attachment?.kind === "project" &&
              m.attachment.projectId === project.id,
          ),
      ).toBe(true),
    );
  });
});
