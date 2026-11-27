from langchain_ollama import ChatOllama
from api.routes.ollama_verify import OLLAMA_BASE_URL, get_active_model
from schemas.PaperDetails import PaperAnalysis

_cached_model_name: str | None = None
_cached_structured_llm = None

async def get_structured_llm(
    model_name: str | None = None,
    force_refresh: bool = False,
):
    global _cached_model_name, _cached_structured_llm

    resolved_model = await get_active_model(model_name)

    if (
        force_refresh
        or _cached_structured_llm is None
        or _cached_model_name != resolved_model
    ):
        llm = ChatOllama(
            model=resolved_model,
            base_url=OLLAMA_BASE_URL,
            temperature=0.1,
            num_ctx=8192,
            num_predict=1536,
            keep_alive="2m",
        )
        _cached_structured_llm = llm.with_structured_output(
            PaperAnalysis,
            method="json_schema",
        )
        _cached_model_name = resolved_model

    return _cached_structured_llm