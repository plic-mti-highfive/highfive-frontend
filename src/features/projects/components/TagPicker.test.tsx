// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { setupMswServer } from "@/test/msw";
import { renderWithProviders } from "@/test/render";
import { TagPicker } from "./TagPicker";

setupMswServer();

function Harness() {
  const [tags, setTags] = useState<string[]>([]);
  return <TagPicker selected={tags} onChange={setTags} variant="chips" />;
}

async function setup() {
  const user = userEvent.setup();
  renderWithProviders(<Harness />);
  const input = await screen.findByRole("searchbox", {
    name: "Rechercher un thème",
  });
  return { user, input };
}

describe("TagPicker — recherche", () => {
  it("filtre sans tenir compte des accents ni de la casse", async () => {
    const { user, input } = await setup();
    await user.type(input, "EVENEMENT");
    expect(screen.getByRole("button", { name: "Événement" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Écriture" })).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("1 thème");
  });

  it("affiche un état vide sans correspondance", async () => {
    const { user, input } = await setup();
    await user.type(input, "zzzz");
    expect(
      screen.getAllByText("Aucun thème ne correspond.").length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("status").textContent).toBe(
      "Aucun thème ne correspond.",
    );
  });

  it("Entrée choisit le premier résultat et vide le champ", async () => {
    const { user, input } = await setup();
    await user.type(input, "ecrit{Enter}");
    expect((input as HTMLInputElement).value).toBe("");
    expect(
      screen
        .getByRole("button", { name: "Écriture" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("Échap vide le champ", async () => {
    const { user, input } = await setup();
    await user.type(input, "video{Escape}");
    expect((input as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: "Écriture" })).toBeTruthy();
  });
});
