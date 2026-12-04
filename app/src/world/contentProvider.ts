/**
 * Exhibition content provider (exploits catalogue).
 *
 * The nuit baa reference proposes serving exploit articles "via un MCP". MCP is a protocol for AI
 * clients to call tools; it is a good fit for the GUIDE agent, not as the only path a visitor's
 * browser depends on to read an exhibit. Decision (DECISIONS ADR-031): the museum always reads a
 * local, versioned catalogue (works offline / PWA, no network dependency); a future MCP server
 * exposes the SAME operations as tools, so either side can be swapped without UI changes:
 *
 *   tool list_exploits   { domaine?: EditorialDomainId, annee?: number, nature?: 'réel'|'imaginé' } -> Exploit[]
 *   tool get_exploit     { id: string } -> Exploit | null
 *   tool search_exploits { requete: string, limite?: number } -> Exploit[]
 *
 * Kimi's verified sources (KIM-V7-001) are merged over the transcription at this layer.
 */
import { EXPLOITS, type EditorialDomainId, type Exploit, type ExploitNature } from '@/data/exploits'

export interface ExploitQuery { domaine?: EditorialDomainId; annee?: number; nature?: ExploitNature }

export interface ContentProvider {
  readonly id: string
  listExploits(query?: ExploitQuery): Exploit[]
  getExploit(id: string): Exploit | null
  searchExploits(requete: string, limite?: number): Exploit[]
}

/** Lower-case, accents removed: "Énergie" ~ "energie". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Covers the stated period; "Vers N" covers only N. */
function coversYear(e: Exploit, annee: number) {
  return annee >= e.debut && annee <= (e.fin ?? e.debut)
}

const STOP = new Set(['le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'et', 'en', 'au', 'aux', 'a', 'l', 'd', 'que', 'qui', 'quoi', 'est', 'il', 'y', 'sur', 'pour', 'dans', 'par', 'ce', 'cette', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'pourquoi', 'me', 'moi', 'vous', 'parle', 'parlez', 'dis', 'dites', 'passe', 's', 'plus', 'ou'])

export class LocalContentProvider implements ContentProvider {
  readonly id = 'local-catalogue'
  private readonly items: readonly Exploit[]
  private readonly index: readonly { e: Exploit; text: string }[]
  constructor(items: readonly Exploit[] = EXPLOITS) {
    this.items = items
    this.index = items.map((e) => ({ e, text: normalize(`${e.titre} ${e.texte} ${e.periode} ${e.domaine}`) }))
  }
  listExploits(query: ExploitQuery = {}): Exploit[] {
    return this.items.filter((e) => (!query.domaine || e.domaine === query.domaine)
      && (query.annee === undefined || coversYear(e, query.annee))
      && (!query.nature || e.nature === query.nature))
  }
  getExploit(id: string): Exploit | null {
    return this.items.find((e) => e.id === id) ?? null
  }
  searchExploits(requete: string, limite = 5): Exploit[] {
    const terms = normalize(requete).split(/[^a-z0-9-]+/).filter((t) => t.length > 2 && !STOP.has(t))
    if (!terms.length) return []
    return this.index
      .map(({ e, text }) => ({ e, score: terms.reduce((s, t) => s + (text.includes(t) ? (normalize(e.titre).includes(t) ? 3 : 1) : 0), 0) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.e.anneeAncre - b.e.anneeAncre)
      .slice(0, Math.max(1, Math.min(limite, 10)))
      .map((r) => r.e)
  }
}

let provider: ContentProvider = new LocalContentProvider()
export const contentProvider = (): ContentProvider => provider
/** For a future MCP-backed provider; it must implement the same synchronous contract over a local cache. */
export function setContentProvider(next: ContentProvider) { provider = next }
