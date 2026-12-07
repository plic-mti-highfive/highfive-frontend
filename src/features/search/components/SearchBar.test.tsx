// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, useNavigate } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { setupMswServer } from "@/test/msw";
import { renderWithProviders } from "@/test/render";
import { SearchBar } from "./SearchBar";

setupMswServer();

function Header() {
  const navigate = useNavigate();
  return (
    <>
      <SearchBar navigate={(to) => void navigate(to)} />
      <Link to="/">Accueil</Link>
    </>
  );
}

function field() {
  return screen.getByLabelText<HTMLInputElement>("Rechercher");
}

describe("recherche de l'en-tête", () => {
  it("garde la recherche tant qu'on est sur les résultats", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Header />);

    await user.type(field(), "chorale{Enter}");
    expect(field().value).toBe("chorale");

    await user.click(screen.getByRole("link", { name: "Accueil" }));
    expect(field().value).toBe("");
  });

  it("reprend la recherche de l'adresse à l'arrivée", () => {
    renderWithProviders(<Header />, { route: "/recherche?q=jardin" });
    expect(field().value).toBe("jardin");
  });
});
