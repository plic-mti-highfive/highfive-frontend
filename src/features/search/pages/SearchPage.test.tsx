// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TAGS } from "@/domain";
import { setupMswServer } from "@/test/msw";
import { renderRoutes } from "@/test/render";
import { SearchPage } from "./SearchPage";

setupMswServer();

describe("SearchPage — recherche de thèmes", () => {
  it("filtre les thèmes proposés et ajoute le premier avec Entrée", async () => {
    const user = userEvent.setup();
    renderRoutes({ "/recherche": <SearchPage /> }, "/recherche");

    await user.click(screen.getByRole("button", { name: /Ajouter un thème/ }));
    const input = screen.getByRole("searchbox", {
      name: "Rechercher un thème",
    });

    await user.type(input, "zzzz");
    expect(screen.getByRole("status").textContent).toBe(
      "Aucun thème ne correspond.",
    );

    await user.clear(input);
    await user.type(input, "evenement{Enter}");
    const id = TAGS.find((t) => t.label === "Événement")!.id;
    expect(screen.getByTestId("location").textContent).toBe(
      `/recherche?tags=${id}`,
    );
  });
});
