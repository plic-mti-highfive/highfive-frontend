// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { setupMswServer } from "@/test/msw";
import { renderWithProviders } from "@/test/render";
import { AuthProvider } from "@shared/contexts";
import CreateProjectPage from "./CreateProjectPage";

setupMswServer();

describe("création d'un projet", () => {
  it("Entrée sur le titre n'ajoute rien à l'accroche", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AuthProvider>
        <CreateProjectPage />
      </AuthProvider>,
    );

    await user.type(screen.getByLabelText("Titre"), "Jardin partagé{Enter}");

    const tagline = screen.getByLabelText<HTMLTextAreaElement>("Accroche");
    expect(tagline.value).toBe("");
  });
});
