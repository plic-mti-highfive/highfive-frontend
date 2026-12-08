// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { demoDataset } from "@/mocks/data";
import { directSophie } from "@/mocks/data/conversations";
import { getDb } from "@/mocks/db";
import { loginAs, setupMswServer } from "@/test/msw";
import { renderWithProviders } from "@/test/render";
import { ConversationDetail } from "./ConversationDetail";

setupMswServer();

async function send(body: string) {
  const alex = demoDataset.users.find((u) => u.username === "alex.rivera")!;
  await loginAs(alex.email);
  const user = userEvent.setup();
  renderWithProviders(
    <ConversationDetail
      conversationId={directSophie.id}
      currentUser={alex}
      onBack={() => {}}
      onLeft={() => {}}
    />,
  );
  await user.type(
    await screen.findByPlaceholderText("Écris ton message…"),
    `${body}{Enter}`,
  );
  return waitFor(() => {
    const sent = getDb()
      .messages.all()
      .find((m) => m.body === body);
    expect(sent).toBeDefined();
    return sent!;
  });
}

describe("envoi d'un lien de fiche", () => {
  it("joint le projet au message", async () => {
    const project = demoDataset.projects.find(
      (p) => p.visibility === "public",
    )!;
    const sent = await send(
      `${window.location.origin}/projets/${project.slug}`,
    );
    expect(sent.attachment).toEqual({
      kind: "project",
      projectId: project.id,
    });
  });

  it("envoie le texte seul si la fiche est introuvable", async () => {
    const sent = await send(`${window.location.origin}/projets/inexistant`);
    expect(sent.attachment).toBeUndefined();
  });
});
