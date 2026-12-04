import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { ProjectTheme } from "@/domain";
import { projectThemeAttributes } from "@shared/lib/projectTheme";

type SetShellTheme = (theme: ProjectTheme | undefined) => void;

const ShellThemeContext = createContext<SetShellTheme | null>(null);

/**
 * Theme de projet porte par la coquille du site (refonte) : sur une fiche
 * personnalisee, l'en-tete, la rangee de themes et le pied prennent la
 * palette du porteur, pas seulement le contenu. La page declare son theme
 * via `useShellProjectTheme`. La palette est posee sur `<body>` : les menus,
 * suggestions et fenetres rendus en portail (hors du conteneur de la page)
 * en heritent aussi.
 */
export function ShellThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ProjectTheme | undefined>(undefined);

  useEffect(() => {
    const attrs = projectThemeAttributes(theme);
    if (!attrs.style) return;
    const body = document.body;
    const vars = Object.entries(attrs.style as Record<string, string>);
    body.setAttribute("data-project-theme", "");
    body.setAttribute(
      "data-project-scheme",
      attrs["data-project-scheme"] ?? "light",
    );
    for (const [name, value] of vars) body.style.setProperty(name, value);
    return () => {
      body.removeAttribute("data-project-theme");
      body.removeAttribute("data-project-scheme");
      for (const [name] of vars) body.style.removeProperty(name);
    };
  }, [theme]);

  return (
    <ShellThemeContext.Provider value={setTheme}>
      {children}
    </ShellThemeContext.Provider>
  );
}

/** A appeler par une page dont le theme doit habiller toute la coquille. Sans coquille (tests, apercu), sans effet. */
// eslint-disable-next-line react-refresh/only-export-components
export function useShellProjectTheme(theme: ProjectTheme | undefined) {
  const setTheme = useContext(ShellThemeContext);
  useEffect(() => {
    if (!setTheme) return;
    setTheme(theme);
    return () => setTheme(undefined);
  }, [setTheme, theme]);
}
