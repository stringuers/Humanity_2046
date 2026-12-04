/**
 * Guide du musée (French). Spatially located in D2 on the future side (GUIDE_SPOT).
 *
 * Knowledge: museum layout, domains and their editorial grouping, passages, challenges, the door
 * rule, the visitor's state and the exploits catalogue (via the content provider).
 * Hard rule (reference §10): the guide NEVER gives the door code. The local engine cannot know it;
 * an optional external agent receives only booleans about the visitor's state and its answer is
 * redacted against the issued code before display.
 *
 * External agent: set VITE_GUIDE_ENDPOINT to a server-side proxy (POST {question, contexte} ->
 * {reponse}). No API key ever ships in the client. Any failure/timeout falls back to the local guide.
 */
import type { Exploit } from '@/data/exploits'
import { editorialDomainById } from '@/data/exploits'
import { CHALLENGES, containsIssuedCode, redactIssuedCode } from './challenges'
import { contentProvider, normalize } from './contentProvider'
import { CHRONOLOGY, DOMAINS, domainById, isYearBuilt, xOfYear } from './worldContract'

export interface GuideContext {
  domain: string | null
  year: number | null
  codeObtained: boolean
  doorOpen: boolean
  visitedYears: number
  discovered: number
  availableChallenges: string[]
}
export interface GuideAnswer { texte: string; exploits: Exploit[]; source: 'local' | 'externe' }

export const GUIDE_SUGGESTIONS = ['Où est la porte ?', 'Comment obtenir le code ?', 'Quels sont les défis ?', 'Que s’est-il passé en 2022 ?'] as const

const domainsSentence = () => DOMAINS.map((d) => `${d.titleFr} (${d.editorial.map((e) => editorialDomainById(e).titre).join(', ')})`).join(', ')

function exploitLine(e: Exploit) {
  return `${e.periode} · ${e.titre} — ${editorialDomainById(e.domaine).titre}${e.nature === 'imaginé' ? ', projection' : ''}`
}

function whereIsYear(year: number) {
  const x = xOfYear(year)
  const side = year < CHRONOLOGY.originYear ? 'à gauche du chemin 2026, côté passé réel' : year > CHRONOLOGY.originYear ? 'à droite du chemin 2026, côté futur imaginé' : 'sur le chemin 2026'
  const built = isYearBuilt(year) ? 'Cette travée est construite : vous pouvez y marcher.' : 'Cette travée n’est pas encore construite dans le musée (seules 2022 à 2030 le sont).'
  return `${year} se trouve ${Math.abs(x).toFixed(0)} m ${side}. ${built}`
}

export function localGuide(question: string, ctx: GuideContext): GuideAnswer {
  const q = normalize(question)
  const say = (texte: string, exploits: Exploit[] = []): GuideAnswer => ({ texte, exploits, source: 'local' })
  const ch1Available = ctx.availableChallenges.includes('ch1')

  if (/euro ?tunnel/.test(q)) {
    return say('Euro Tunnel ne fait pas partie du musée : c’est une page hors ligne, avec des jeux, qui s’affiche quand le réseau tombe.')
  }
  if (/\bcode\b|\bcle\b|mot de passe|recompense|solution/.test(q)) {
    return say(ctx.codeObtained
      ? 'Vous avez obtenu le code du défi 1. Saisissez-le vous-même à la porte du passé : je ne peux pas le répéter.'
      : 'Le code s’obtient en réussissant Museum breach (ch1). Je ne peux pas le donner, ni l’indiquer.')
  }
  const year = /\b(20[0-4]\d)\b/.exec(q)
  if (year) {
    const y = Number(year[1])
    if (y < CHRONOLOGY.firstYear || y > CHRONOLOGY.lastYear) return say(`Le musée couvre ${CHRONOLOGY.firstYear} à ${CHRONOLOGY.lastYear}. Avant ${CHRONOLOGY.firstYear}, c’est la porte du passé — son contenu n’est pas encore défini.`)
    const found = contentProvider().listExploits({ annee: y })
    const head = found.length
      ? `${y} : ${found.length} exploit${found.length > 1 ? 's' : ''} au catalogue${y > CHRONOLOGY.originYear ? ' (des projections plausibles, pas des prédictions)' : ''}. Le catalogue n’est pas encore vérifié par sources.`
      : `Le catalogue ne cite aucun exploit pour ${y}.`
    return say(`${head} ${whereIsYear(y)}`, found.slice(0, 5))
  }
  if (/porte|avant 2006/.test(q) || (/\bpasse\b/.test(q) && !/s ?est ?il passe|qui s ?est passe/.test(q))) {
    return say(ctx.doorOpen
      ? 'La porte du passé est ouverte. Elle est isolée sous le domaine Humanité, côté passé : depuis le vestibule d’entrée, prenez le lien en pointillés à gauche. Ce qu’il y a au-delà (avant 2006) n’est pas encore défini.'
      : 'La porte du passé est isolée sous le domaine Humanité, côté passé : depuis le vestibule d’entrée, prenez le lien en pointillés à gauche. Elle reste verrouillée tant que vous n’avez pas saisi le code du défi 1, Museum breach.')
  }
  if (/museum breach|\bch1\b/.test(q)) {
    return say(`Museum breach (ch1) est ${CHALLENGES[0].emplacement}. Le réussir donne le code de la porte du passé.${ch1Available ? '' : ' Son expérience n’est pas encore installée dans le musée.'}`)
  }
  if (/doc agent|\bch2\b/.test(q)) {
    return say(`Doc Agent (ch2) est ${CHALLENGES[1].emplacement}. Aucune récompense n’est définie pour l’instant.${ctx.availableChallenges.includes('ch2') ? '' : ' Son expérience n’est pas encore installée.'}`)
  }
  if (/defi|challenge|chapitre/.test(q)) {
    return say(`Deux défis se trouvent au-dessus du domaine Planète : Museum breach (ch1), côté passé, qui donne le code de la porte du passé, et Doc Agent (ch2), en haut du chemin 2026, sans récompense définie.${ch1Available ? '' : ' Leurs expériences ne sont pas encore installées : les entrées sont des espaces réservés.'}`)
  }
  if (/ou suis|ou je suis|ma position|quel domaine|quelle annee|ou est-ce/.test(q)) {
    const d = domainById(ctx.domain)
    if (ctx.year === null) return say('Je ne vois pas encore votre position.')
    return say(d ? `Vous êtes dans le domaine ${d.titleFr}, en ${ctx.year} (${ctx.year < 2026 ? 'passé réel' : ctx.year > 2026 ? 'futur imaginé' : 'présent'}).` : `Vous êtes entre deux domaines, à la hauteur de ${ctx.year}.`)
  }
  if (/passage/.test(q)) {
    return say('Deux passages relient les domaines voisins : en 2023 entre Humanité et Technologie, en 2029 entre Technologie et Planète. Le chemin 2026 traverse les trois domaines d’un seul tenant.')
  }
  if (/chemin|\b2026\b|present|rouge/.test(q)) {
    return say('Le chemin 2026 est l’axe commun : il traverse les trois domaines à la même année. À gauche, le passé réel (2006–2026) ; à droite, le futur imaginé (2026–2046). Ce n’est pas un passage obligé.')
  }
  if (/domaine|couche|plan|carte|organis|salle|ou aller/.test(q)) {
    return say(`Trois domaines parallèles, chacun avec sa timeline de 2006 à 2046 : ${domainsSentence()}. Humanité est la plus proche de l’entrée, Planète la plus profonde. Circulez librement, dans l’ordre que vous voulez.`)
  }
  if (/marche|deplac|touche|clavier|controle|bouger/.test(q)) {
    return say('Marchez avec Z Q S D, W A S D ou les flèches ; Maj pour presser le pas. Faites glisser pour regarder, touchez le sol ou la carte pour y aller. E pour lire un exploit ou inspecter un objet.')
  }
  if (/progres|visite|decouv|parcours/.test(q)) {
    return say(`Vous avez parcouru ${ctx.visitedYears} année${ctx.visitedYears > 1 ? 's' : ''} sur 41 et découvert ${ctx.discovered} exposition${ctx.discovered > 1 ? 's' : ''}.${ctx.codeObtained ? ' Vous avez le code du défi 1.' : ''}${ctx.doorOpen ? ' La porte du passé est ouverte.' : ''}`)
  }
  if (/bonjour|salut|qui es|aide|guide|bonsoir/.test(q)) {
    return say('Bonjour, je suis le guide. Je connais le plan du musée, les domaines, les défis et la porte du passé. Demandez-moi aussi ce qui s’est passé une année donnée.')
  }
  const found = contentProvider().searchExploits(question)
  if (found.length) return say('Voici ce que je trouve dans le catalogue (non encore vérifié par sources) :', found)
  return say('Je peux vous aider pour la porte du passé, les défis, les domaines et les exploits d’une année. Essayez : « Que s’est-il passé en 2012 ? »')
}

export { exploitLine }

const ENDPOINT = (import.meta.env.VITE_GUIDE_ENDPOINT as string | undefined)?.trim() || null
export const guideMode = (): 'local' | 'externe' => (ENDPOINT ? 'externe' : 'local')

export async function askGuide(question: string, ctx: GuideContext): Promise<GuideAnswer> {
  const clean = question.slice(0, 400)
  // Code questions never leave the browser.
  if (!ENDPOINT || /\bcode\b|\bcle\b|mot de passe/.test(normalize(clean))) return localGuide(clean, ctx)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 6000)
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST', credentials: 'omit', signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: clean, langue: 'fr', contexte: { ...ctx } }),
    })
    if (!response.ok) throw new Error(`guide HTTP ${response.status}`)
    const data: unknown = await response.json()
    const text = typeof (data as { reponse?: unknown })?.reponse === 'string' ? (data as { reponse: string }).reponse.trim().slice(0, 1200) : ''
    if (!text) throw new Error('empty guide answer')
    return { texte: containsIssuedCode(text) ? redactIssuedCode(text) : text, exploits: [], source: 'externe' }
  } catch {
    return localGuide(clean, ctx)
  } finally {
    window.clearTimeout(timer)
  }
}
