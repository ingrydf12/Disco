from langchain_ollama import ChatOllama
from api.routes.ollama_verify import get_active_model
from schemas.PaperDetails import PaperAnalysis

_cached_model_name: str | None = None
_cached_structured_llm = None

async def get_structured_llm(force_refresh: bool = False):
    global _cached_model_name, _cached_structured_llm

    model_name = await get_active_model()

    if (
        force_refresh
        or _cached_structured_llm is None
        or _cached_model_name != model_name
    ):
        llm = ChatOllama(
            model=model_name,
            base_url="http://127.0.0.1:11434",
            temperature=0.1,
            num_ctx=8192,
            num_predict=2048,
            keep_alive="30s",
        )
        _cached_structured_llm = llm.with_structured_output(
            PaperAnalysis,
            method="json_schema",
        )
        _cached_model_name = model_name

    return _cached_structured_llm
