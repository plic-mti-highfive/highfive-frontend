# HighFive! — frontend

React 19 + TS 6 + Vite 8, Tailwind 4, base-ui, TanStack Query, zod, MSW, tldraw. pnpm, Node >= 24.
Projet quasi terminé : le travail restant = refactors et correctifs ciblés. Pas de nouvelle feature, pas de réécriture spontanée.

## Carte du code

- `src/app/` router (routes FR), providers, guards, layouts
- `src/domain/` schémas zod = **seule** source des types (`z.infer`). Jamais d'`interface Project/User/...` ailleurs.
- `src/api/<domaine>.ts` fetch via `client.ts` (`ApiError`) ; `src/api/queries/<domaine>.ts` hooks TanStack Query, clés dans `queries/keys.ts`
- `src/mocks/` MSW = spec backend (handlers valident entrée/sortie avec `src/domain/`), store `db.ts`, jeu de démo `data/`
- `src/shared/ui/` primitives (export via `index.ts`) ; `shared/components/` composants transverses ; `shared/lib/` utilitaires
- `src/features/<feature>/{pages,components,lib,hooks}`
- Alias : `@/*` → `src/*`, `@shared/*`, `@features/*`

## Règles non négociables

- **Zéro valeur visuelle en dur** dans `src/**/*.{ts,tsx}` (hex, palette Tailwind brute, `text-[13px]`, `style={{}}` visuel sauf variables CSS `--x`). Tokens de `src/index.css` uniquement. Vérifié par `pnpm check:tokens` (exceptions listées en tête de `scripts/check-tokens.mjs`).
- Pages composent `@shared/ui`, ne re-stylent pas de headless.
- Tout fetch via hooks `src/api/queries/` — jamais `useState`+`useEffect` de fetch.
- Toute route API touchée : mettre à jour schéma `src/domain/` + handler MSW ensemble.
- États d'écran : `Skeleton`, `EmptyState`, `ErrorState`.
- UI : vocabulaire du glossaire (fiche, Le Lab, Mur, Étapes, porteur/co-porteur/membre/observateur, highfive, annonce), tutoiement, casse de phrase, pas d'emoji.
- Décisions `V2-x` détaillées dans `docs/v2/CONVENTIONS.md` (ignorer le chemin Windows et la mention de branche `v2`, obsolètes).

## Vérification

- `pnpm test` = vitest en **mode watch** → ne jamais lancer. Utiliser `pnpm exec vitest run <chemin>` ciblé sur les fichiers touchés.
- Itération : `pnpm exec tsc -b`, `pnpm exec eslint <fichiers>`, `pnpm check:tokens`.
- Fin de tâche : `pnpm check` (tsc + eslint + tokens + vitest run). `pnpm build` seulement si config/build touchés.
- Tests : `setupMswServer()` (`src/test/msw.ts`) + `renderWithProviders` / `renderRoutes` (`src/test/render.tsx`). Réutiliser, ne pas recréer de providers.
- Ne pas lancer `pnpm dev` ni de navigateur sauf demande explicite.

## Économie de tokens

- **Ne jamais lire en entier** (grep ciblé ou `graphify section "<titre>"`) :
  `pnpm-lock.yaml`, `graphify-out/{graph.json,graph.html,manifest.json}`, `docs/CAHIER-DE-TESTS.md` (115K), `docs/v2/backend/openapi.yaml` (87K), `docs/v2/backend/SPEC.md` (57K), `docs/v2/API-ROUTES.md` (36K), `DESIGN.md` (21K), `src/index.css` (19K), `CHANGELOG.md`.
- Ignorer `dist/`, `node_modules/`, `coverage/`.
- Lire un fichier source par plage (`offset`/`limit`) quand la ligne est connue.
- Un seul sous-agent max, et seulement pour une exploration large ; sinon outils directs.
- Réponses : pas de récap du diff ni de liste des fichiers lus. Dire ce qui a changé, résultat des vérifs, points ouverts. Rien d'autre.
- Refactor : rester dans le périmètre demandé. Pas de commentaires narratifs ajoutés, pas de nouveaux fichiers `.md`, pas de renommages opportunistes.

## Git

- Branche de travail `dev`, PR vers `main`. Commit/push seulement sur demande.
- Conventional Commits en français, scope = feature : `fix(home): ...`, `refactor(api): ...`, `test(projects): ...`.
- Pre-commit (husky + lint-staged) : prettier + check:tokens.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
