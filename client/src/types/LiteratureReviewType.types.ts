export const REVIEW_TYPES = {
  narrative: {
    label: "Narrativa",
    description:
      "Revisão descritiva e qualitativa, indicada para fundamentação teórica e contextualização geral da literatura.",
  },
  integrative: {
    label: "Integrativa",
    description:
      "Síntese rigorosa que combina estudos teóricos e empíricos de diferentes metodologias para integrar conceitos e evidências.",
  },
  systematic: {
    label: "Sistemática",
    description:
      "Protocolo estruturado e reprodutível para reunir, avaliar criticamente e sintetizar estudos primários sobre uma questão específica.",
  },
} as const;

export type ReviewType = keyof typeof REVIEW_TYPES;

export const REVIEW_TYPE_OPTIONS = (
  Object.keys(REVIEW_TYPES) as ReviewType[]
).map((value) => ({ value, ...REVIEW_TYPES[value] }));

export function isReviewType(value: unknown): value is ReviewType {
  return typeof value === "string" && value in REVIEW_TYPES;
}
