export const REVIEW_TYPES = {
  narrative: {
    label: "Narrativa",
    description:
      "Revisão descritiva e qualitativa da literatura, boa para identificar tendências e lacunas no conhecimento atual.",
  },
  investigative: {
    label: "Investigativa",
    description:
      "Análise crítica e técnica com foco em evidências, arquitetura, métricas e detalhamento metodológico.",
  },
  systematic: {
    label: "Sistemática",
    description:
      "Protocolo estruturado e reprodutível (estilo PRISMA), com síntese imparcial e quantitativa da literatura.",
  },
} as const;

export type ReviewType = keyof typeof REVIEW_TYPES;

export const REVIEW_TYPE_OPTIONS = (
  Object.keys(REVIEW_TYPES) as ReviewType[]
).map((value) => ({ value, ...REVIEW_TYPES[value] }));

export function isReviewType(value: unknown): value is ReviewType {
  return typeof value === "string" && value in REVIEW_TYPES;
}
