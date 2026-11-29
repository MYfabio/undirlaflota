/**
 * Límit de codis de classe erronis, en memòria (un sol procés). Només compten
 * els errors: una aula sencera surt a internet amb la mateixa adreça i entrar
 * bé no ha de gastar res.
 */
const MAX_ERRORS = 100;
const FINESTRA_MS = 10 * 60_000;
const errors = new Map<string, { n: number; fins: number }>();

/** Railway posa x-real-ip; el primer valor de x-forwarded-for el pot escriure el client. */
export function adreca(req: Request): string {
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "local";
}

function actual(clau: string, ara: number) {
  const e = errors.get(clau);
  if (e && ara > e.fins) {
    errors.delete(clau);
    return undefined;
  }
  return e;
}

export function massaErrors(clau: string, ara = Date.now()): boolean {
  return (actual(clau, ara)?.n ?? 0) >= MAX_ERRORS;
}

export function anotaError(clau: string, ara = Date.now()): void {
  const e = actual(clau, ara);
  if (e) e.n += 1;
  else {
    if (errors.size > 10_000) errors.clear();
    errors.set(clau, { n: 1, fins: ara + FINESTRA_MS });
  }
}
