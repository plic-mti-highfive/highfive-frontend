// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { findProjectSlug } from "./projectLink";

const url = (path: string) => `${window.location.origin}${path}`;

describe("findProjectSlug", () => {
  it.each([
    url("/projets/mon-projet"),
    `Regarde ${url("/projets/mon-projet")}.`,
    `(${url("/projets/mon-projet")})`,
    url("/projets/mon-projet/lab?vue=mur#haut"),
  ])("trouve le slug dans %s", (body) => {
    expect(findProjectSlug(body)).toBe("mon-projet");
  });

  it.each([
    "Salut",
    "/projets/mon-projet",
    "https://ailleurs.example/projets/mon-projet",
    url("/projets/nouveau"),
    url("/projets/"),
  ])("ignore %s", (body) => {
    expect(findProjectSlug(body)).toBeUndefined();
  });
});
