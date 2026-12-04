// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { loginAs, setupMswServer } from "@/test/msw";
import { renderRoutes } from "@/test/render";
import HomePage from "./HomePage";

setupMswServer();

describe("HomePage (Découvrir)", () => {
  it("visiteur : mosaïque à la une puis un seul bloc à onglets", async () => {
    const user = userEvent.setup();
    renderRoutes({ "/": <HomePage /> }, "/");

    expect(
      await screen.findByRole("heading", { name: "À la une" }),
    ).toBeTruthy();

    const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
    expect(tabs).toEqual(
      expect.arrayContaining(["Cherchent du monde", "Aimés cette semaine"]),
    );
    // Plus de pile de sections de même forme : une seule section à titre.
    expect(screen.queryByRole("heading", { name: "Tout juste lancés" })).toBe(
      null,
    );

    const second = screen.getByRole("tab", { name: "Aimés cette semaine" });
    await user.click(second);
    expect(second.getAttribute("aria-selected")).toBe("true");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getAllByRole("link").length).toBeGreaterThan(0);
    expect(within(panel).getAllByRole("link").length).toBeLessThanOrEqual(4);
  });

  it("connecté : « Pour toi » rejoint la mosaïque, les onglets montrent d'abord d'autres projets", async () => {
    await loginAs("alex.rivera@example.com");
    renderRoutes({ "/": <HomePage /> }, "/");

    const mosaic = (
      await screen.findByRole("heading", { name: "À la une et pour toi" })
    ).closest("section")!;
    const inMosaic = new Set(
      within(mosaic)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
        .filter((href) => href?.startsWith("/projets/")),
    );
    expect(inMosaic.size).toBeGreaterThan(1);

    const panel = screen.getByRole("tabpanel");
    const inTabs = within(panel)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(inMosaic.has(inTabs[0])).toBe(false);
  });
});
