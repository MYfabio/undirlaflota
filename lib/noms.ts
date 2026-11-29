/**
 * Noms que es poden ensenyar a l'alumnat: nom i inicial, mai cognoms. A
 * l'alumnat s'entra sense contrasenya (codi de classe), o sigui que tot el que
 * veu un company es pot considerar visible per a qui tingui el codi. El panell
 * del docent (amb Google) sí que ensenya el nom sencer.
 */
import type { GameState } from "./gameEngine";

const PARTICULES = new Set(["de", "del", "dels", "la", "las", "les", "los", "el", "i", "y", "da", "do", "van", "von", "d", "l"]);

export function nomCurt(raw: string | null | undefined): string {
  let s = String(raw ?? "").trim();
  // «Cognoms, Nom» (format habitual en alguns centres)
  const coma = s.indexOf(",");
  if (coma > -1) s = `${s.slice(coma + 1).trim()} ${s.slice(0, coma).trim()}`.trim();
  const parts = s.split(/[\s._]+/).filter(Boolean);
  // sufix numèric que es posa als noms repetits («Joan Garcia 2»)
  const sufix = parts.length > 1 && /^\d+$/.test(parts[parts.length - 1]) ? ` ${parts.pop()}` : "";
  const [nom, ...resta] = parts;
  if (!nom) return "?";
  const cognom = resta.find((p) => !PARTICULES.has(p.toLowerCase()) && /^\p{L}/u.test(p));
  if (!cognom) return nom + sufix;
  if (cognom.length === 1) return `${nom} ${cognom}${sufix}`;
  return `${nom} ${[...cognom][0].toUpperCase()}.${sufix}`;
}

/** Nom curt per identificador; si dos queden iguals, es numeren perquè es distingeixin. */
export function nomsCurts(jugadors: { id: string; username: string }[]): Map<string, string> {
  const vistos = new Map<string, number>();
  const noms = new Map<string, string>();
  for (const j of [...jugadors].sort((a, b) => a.id.localeCompare(b.id))) {
    const curt = nomCurt(j.username);
    const n = (vistos.get(curt) ?? 0) + 1;
    vistos.set(curt, n);
    noms.set(j.id, n === 1 ? curt : `${curt} (${n})`);
  }
  return noms;
}

/** Una partida tal com es desa o s'envia: els dos noms, curts. */
export function partidaSenseCognoms<T extends GameState | null | undefined>(state: T): T {
  for (const p of [state?.players?.a, state?.players?.b]) {
    if (p && typeof p.name === "string") p.name = nomCurt(p.name);
  }
  return state;
}
