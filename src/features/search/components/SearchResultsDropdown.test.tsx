// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TAGS } from "@/domain";
import { setupMswServer } from "@/test/msw";
import { renderWithProviders } from "@/test/render";
import { SearchResultsDropdown } from "./SearchResultsDropdown";

setupMswServer();

describe("SearchResultsDropdown", () => {
  it("propose les thèmes, sans tenir compte des accents", async () => {
    const user = userEvent.setup();
    const navigate = vi.fn();
    renderWithProviders(
      <SearchResultsDropdown query="evenement" navigate={navigate} />,
    );

    await user.click(
      await screen.findByRole("button", {
        name: "Projets du thème Événement",
      }),
    );
    const id = TAGS.find((t) => t.label === "Événement")!.id;
    expect(navigate).toHaveBeenCalledWith(`/recherche?tags=${id}`);
  });
});
