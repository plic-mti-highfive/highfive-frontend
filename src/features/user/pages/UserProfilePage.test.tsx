// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { getDb } from "@/mocks/db";
import { loginAs, setupMswServer } from "@/test/msw";
import { renderWithProviders } from "@/test/render";
import { AuthProvider } from "@shared/contexts";
import UserProfilePage from "./UserProfilePage";

setupMswServer();

const FRESQUE = "fresque-murale-collaborative";

function renderProfile(username: string) {
  return renderWithProviders(
    <AuthProvider>
      <Routes>
        <Route path="/u/:pseudo" element={<UserProfilePage />} />
      </Routes>
    </AuthProvider>,
    { route: `/u/${username}` },
  );
}

describe("brouillons et archives sur le profil", () => {
  it.each([
    ["draft", "Brouillon"],
    ["archived", "Archivé"],
  ] as const)("le porteur retrouve un projet %s", async (state, label) => {
    await loginAs("alex.rivera@example.com");
    getDb().projects.update((p) => p.slug === FRESQUE, { state });
    const title = getDb().projects.findOne((p) => p.slug === FRESQUE)!.title;

    renderProfile("alex.rivera");

    await screen.findByRole("heading", { name: /Brouillons et archives/ });
    screen.getByRole("link", { name: title });
    screen.getByText(label);
  });

  it("personne d'autre ne les voit", async () => {
    getDb().projects.update((p) => p.slug === FRESQUE, { state: "draft" });
    const title = getDb().projects.findOne((p) => p.slug === FRESQUE)!.title;

    renderProfile("alex.rivera");

    await screen.findByRole("heading", { name: /Ses projets/ });
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: /Brouillons et archives/ }),
      ).toBeNull(),
    );
    expect(screen.queryByRole("link", { name: title })).toBeNull();
  });
});
