import { useCallback, useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";

/**
 * Retient la personne tant que des changements ne sont pas enregistres :
 * navigation interne (liens, boutons, retour du navigateur) via `blocker`,
 * fermeture ou rechargement de l'onglet via `beforeunload`.
 *
 * `allowLeave` leve la garde avant une navigation voulue par la page elle-meme
 * (enregistrement, suppression), que `dirty` ne reflete pas encore.
 */
export function useUnsavedChangesGuard(dirty: boolean) {
  const allowed = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !allowed.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  const allowLeave = useCallback(() => {
    allowed.current = true;
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  return { blocker, allowLeave };
}
