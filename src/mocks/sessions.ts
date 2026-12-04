/**
 * Sessions du mock (jeton -> userId). En navigateur, elles sont recopiees
 * dans localStorage : le jeton client survit deja a un rechargement
 * (tokenStorage), la session cote mock doit donc survivre aussi, sinon toute
 * page privee rechargee renvoie vers /connexion. En test (ou hors
 * navigateur) : Map en memoire seule, pour que chaque test parte de zero.
 */
const STORAGE_KEY = "highfive.mock.sessions";

function storage(): Storage | undefined {
  if (import.meta.env.MODE === "test") return undefined;
  return typeof localStorage === "undefined" ? undefined : localStorage;
}

class PersistedSessions extends Map<string, string> {
  private ready = false;

  constructor() {
    super();
    try {
      const raw = storage()?.getItem(STORAGE_KEY);
      if (raw) {
        for (const [token, userId] of JSON.parse(raw) as [string, string][]) {
          super.set(token, userId);
        }
      }
    } catch {
      storage()?.removeItem(STORAGE_KEY);
    }
    this.ready = true;
  }

  private save(): void {
    if (!this.ready) return;
    storage()?.setItem(STORAGE_KEY, JSON.stringify([...this.entries()]));
  }

  override set(token: string, userId: string): this {
    super.set(token, userId);
    this.save();
    return this;
  }

  override delete(token: string): boolean {
    const deleted = super.delete(token);
    this.save();
    return deleted;
  }

  override clear(): void {
    super.clear();
    this.save();
  }
}

export function createSessions(): Map<string, string> {
  return new PersistedSessions();
}
