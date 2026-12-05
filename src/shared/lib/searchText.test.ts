import { describe, expect, it } from "vitest";
import { filterByLabel, normalizeSearchText } from "./searchText";

describe("normalizeSearchText", () => {
  it("ignore la casse et les accents", () => {
    expect(normalizeSearchText("  Événement ")).toBe("evenement");
  });
});

describe("filterByLabel", () => {
  const items = [
    { label: "Événement" },
    { label: "Écriture" },
    { label: "Jeu vidéo" },
  ];

  it("trouve un libellé accentué depuis une saisie sans accent", () => {
    expect(filterByLabel(items, "EVENE", (i) => i.label)).toEqual([
      { label: "Événement" },
    ]);
  });

  it("renvoie tout pour une saisie vide", () => {
    expect(filterByLabel(items, "  ", (i) => i.label)).toHaveLength(3);
  });

  it("renvoie une liste vide sans correspondance", () => {
    expect(filterByLabel(items, "zzz", (i) => i.label)).toEqual([]);
  });
});
