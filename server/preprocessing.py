"""Pré-processamento de texto de artigos: detecção de seções e chunking semântico.

Puro-Python (stdlib only) para poder ser testado sem FastAPI/Ollama.

Duas saídas importantes para o pipeline:
1. `sections`: segmentos rotulados por categoria canônica
   (abstract, introduction, related_work, methodology, experiments, results,
   discussion, conclusion, limitations, references, other).
2. `chunks`: blocos <= max_chars com *overlap* entre vizinhos, respeitando
   parágrafos e limites de sentença — evita cortes no meio da frase como fazia
   o corte bruto por páginas (`max_pages=6`).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

# --------------------------------------------------------------------------
# Detecção de seções
# --------------------------------------------------------------------------

CATEGORIES = [
    "abstract",
    "introduction",
    "related_work",
    "methodology",
    "experiments",
    "results",
    "discussion",
    "conclusion",
    "limitations",
    "references",
    "other",
]

@dataclass
class Section:
    name: str                 # rótulo original detectado (ou vazio p/ trecho antes de qualquer heading)
    category: str             # uma de CATEGORIES
    text: str = ""            # corpo da seção
    index: int = 0            # ordem no documento


_HEADING_PATTERNS = [
    # "1 Introduction", "2. Related Work", "III METHODOLOGY", "4 Experiments and Results"...
    re.compile(
        r"^\s*(?:section\s*)?(?:[1-9][0-9]{0,2}|[ivxlcdm]+)[.)\s]+"
        r"(?!\s*(?:of|in|the|and|a|an|to|for|by)\b)(\S.{0,80})$",
        re.IGNORECASE | re.MULTILINE,
    ),
    # Cabeçalhos não numerados comuns em artigos (linhas curtas próprias).
    re.compile(
        r"^\s*(abstract|summary|resumo|introduction|related work|literature review|background|"
        r"methodology|proposed method|our approach|experiments|experimental setup|results|"
        r"discussion|conclusion|limitations|acknowledgments|references|bibliography|"
        r"appendix|supplementary material)\s*:?\s*$",
        re.IGNORECASE | re.MULTILINE,
    ),
]

# Regras de categoria, em ordem de prioridade (primeira vitória vence).
_CATEGORY_RULES: list[tuple[str, re.Pattern]] = [
    ("abstract",      re.compile(r"\babstract\b|\bkurzrfassung\b|\bresumo\b", re.I)),
    ("references",    re.compile(r"\breferences\b|\bbibliography\b|\bliteratur\b", re.I)),
    ("conclusion",    re.compile(r"\bconclus(?:ion|ions?)\b|\bfinal\s+remarks\b|\bclosing remarks\b", re.I)),
    ("related_work",  re.compile(r"\brelated work\b|\bliterature review\b|\bprior work\b|\bbackground\b", re.I)),
    ("introduction",  re.compile(r"\bintroduction\b|\bmotivation\b|\bproblem statement\b", re.I)),
    ("experiments",   re.compile(r"\bexperiment(?:s|al)?\b|\bevaluation\b|\bempirical study\b|\bstudy design\b", re.I)),
    ("results",       re.compile(r"\bresult(?:s|at)?\b|\bfindings\b|\bperformance\b", re.I)),
    ("discussion",    re.compile(r"\bdiscussion\b|\banalysis\b|\binterpretation\b", re.I)),
    ("limitations",   re.compile(r"\blimitation(?:s)?\b|\bconclusions?\s+and\s+limitations\b", re.I)),
    ("methodology",   re.compile(r"\bmethod(?:ology|s)?\b|\bproposed (?:approach|method)\b|\barchitecture\b|\balgorithm\b|\btechnical details\b", re.I)),
]


def classify_heading(label: str) -> str:
    """Mapeia um rótulo de seção ('3 METHODOLOGY', 'Related Work') para categoria canônica."""
    for category, pattern in _CATEGORY_RULES:
        if pattern.search(label):
            return category
    return "other"


def find_headings(text: str) -> list[tuple[int, str]]:
    """Retorna (posicao_inicial, rotulo) das linhas que parecem títulos de seção.

    O padrão pode começar no '\\n' que termina a linha anterior (por causa do `^`
    em MULTILINE), então localizamos o começo real da linha para não devolver rótulo vazio.
    """
    found: list[tuple[int, str]] = []
    for pattern in _HEADING_PATTERNS:
        for m in pattern.finditer(text):
            line_start = text.rfind("\n", 0, m.start()) + 1
            if text.startswith("\n", m.start(), m.start() + 1):
                # match começou no newline que ENCERRA a linha anterior -> pula para o próximo
                line_start = text.find("\n", m.start()) + 1
            line_end = text.find("\n", line_start)
            label = (text[line_start:line_end] if line_end != -1 else text[line_start:]).strip()
            if not label:
                continue
            found.append((line_start, label))
    # remove duplicatas da mesma posição (padrões sobrepostos) mantendo ordem
    out, seen = [], set()
    for pos, label in sorted(found, key=lambda x: x[0]):
        if pos in seen:
            continue
        seen.add(pos)
        out.append((pos, label))
    return out


def extract_sections(text: str) -> list[Section]:
    """Fatia o texto em seções rotuladas por categoria canônica."""
    headings = find_headings(text)
    sections: list[Section] = []

    # Trecho anterior ao primeiro título (cabeçalho do PDF, título do artigo etc.)
    body_start = headings[0][0] if headings else len(text)
    preamble = text[:body_start].strip()
    if preamble:
        sections.append(Section(name="(preamble)", category="other", text=preamble, index=0))

    for i, (pos, label) in enumerate(headings):
        end = headings[i + 1][0] if i + 1 < len(headings) else len(text)
        sections.append(
            Section(name=label, category=classify_heading(label), text=text[pos:end].strip(), index=len(sections))
        )

    # Se nada foi detectado, devolve o documento inteiro como "other"
    if not sections:
        sections.append(Section(name="", category="other", text=text.strip(), index=0))

    return sections


# --------------------------------------------------------------------------
# Chunking respeitando parágrafos
# --------------------------------------------------------------------------

_SENTENCE_END = re.compile(r"(?<=[.!?])\s+(?=[A-ZÀ-Ü0-9\"'])")


def split_long_paragraph(paragraph: str, max_chars: int) -> list[str]:
    """Quebra um parágrafo longo em pedaços <= max_chars, cortando em fim de sentença."""
    if len(paragraph) <= max_chars:
        return [paragraph]
    pieces, current = [], ""
    sentences = _SENTENCE_END.split(paragraph)
    for sentence in sentences:
        if len(current) + len(sentence) + 1 > max_chars and current:
            pieces.append(current.strip())
            current = sentence
        else:
            current = f"{current} {sentence}".strip() if current else sentence
    if current.strip():
        pieces.append(current.strip())
    return pieces


def build_chunks(
    text: str,
    max_chars: int = 6_000,
    overlap_chars: int = 400,
) -> list[str]:
    """Converte texto em chunks <= max_chars, com pequena sobreposição de contexto.

    Estratégia: acumula parágrafos até estourar o limite; nunca corta parágrafo curto
    no meio. Parágrafos gigantes são quebrados por sentença. O início de cada chunk
    repete os últimos `overlap_chars` do anterior (mitiga perda de referência tipo
    'o método X acima').
    """
    paragraphs = [p.strip() for p in re.split(r"\n{2,}", text) if p.strip()]
    chunks: list[str] = []
    buffer = ""
    previous_tail = ""

    for paragraph in paragraphs:
        for piece in split_long_paragraph(paragraph, max_chars - (len(previous_tail) + 1)):
            candidate = f"{previous_tail}\n{piece}" if previous_tail else piece
            if len(buffer) + len(candidate) + 1 > max_chars and buffer:
                chunks.append(buffer.strip())
                previous_tail = buffer.strip()[-overlap_chars:] if len(buffer) > overlap_chars else ""
                buffer = candidate
            else:
                buffer = f"{buffer}\n{candidate}" if buffer else candidate

    if buffer.strip():
        chunks.append(buffer.strip())

    # Filtro anti-redundância: descarta chunks idênticos consecutivos
    filtered = []
    for c in chunks:
        if not filtered or filtered[-1] != c:
            filtered.append(c)
    return filtered


# --------------------------------------------------------------------------
# Priorização por tipo de revisão (para orçamento apertado / modo single-pass)
# --------------------------------------------------------------------------

# Ordem de leitura recomendada quando há teto de tokens/chamadas.
REVIEW_READING_PRIORITY: dict[str, list[str]] = {
    "investigative": ["abstract", "introduction", "methodology", "experiments", "results", "discussion", "conclusion", "related_work"],
    "systematic":    ["abstract", "introduction", "methodology", "experiments", "results", "limitations", "discussion", "conclusion"],
    "narrative":     ["abstract", "introduction", "related_work", "discussion", "conclusion", "methodology", "results"],
}


def prioritize_sections(sections: list[Section], review_type: str, max_sections: int | None = None) -> list[Section]:
    """Reordena seções pela prioridade do tipo de revisão, com corte opcional."""
    order = REVIEW_READING_PRIORITY.get(review_type, REVIEW_READING_PRIORITY["investigative"])
    ranked = sorted(
        sections,
        key=lambda s: order.index(s.category) if s.category in order else len(order),
    )
    if max_sections:
        ranked = ranked[:max_sections]
    return ranked
