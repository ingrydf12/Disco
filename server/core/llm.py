import ollama
from functools import lru_cache
from langchain_ollama import ChatOllama
from api.routes.ollama_verify import OLLAMA_BASE_URL, get_active_model
from schemas.PaperDetails import PaperAnalysis

NUM_PREDICT = 3072
CTX_BUCKETS = (4096, 8192, 16384, 32768, 65536)
GLOBAL_CTX_CAP = 16384
FALLBACK_NATIVE_CTX = 4096

_client = ollama.AsyncClient(host=OLLAMA_BASE_URL)
_native_ctx: dict[str, int] = {}
_llm_cache: dict[tuple[str, int], object] = {}
MAX_CACHED_LLMS = 6

async def list_models() -> list[str]:
    resp = await _client.list()
    return sorted(m.model for m in resp.models)

async def native_ctx(model: str) -> int:
    if model not in _native_ctx:
        info = await _client.show(model)
        mi = info.modelinfo or {}
        key = next((k for k in mi if k.endswith(".context_length")), None)
        _native_ctx[model] = int(mi[key]) if key else FALLBACK_NATIVE_CTX
    return _native_ctx[model]

async def usable_ctx(model: str) -> int:
    return min(await native_ctx(model), GLOBAL_CTX_CAP)

async def pick_ctx(model: str, prompt_tokens: int) -> int | None:
    need = prompt_tokens + NUM_PREDICT + 256
    limit = await usable_ctx(model)
    for b in CTX_BUCKETS:
        if b > limit:
            break
        if need <= b:
            return b
    return None

async def get_structured_llm(model_name: str | None, num_ctx: int,
                             force_refresh: bool = False):
    resolved = await get_active_model(model_name)
    key = (resolved, num_ctx)

    if force_refresh or key not in _llm_cache:
        if len(_llm_cache) >= MAX_CACHED_LLMS:
            _llm_cache.pop(next(iter(_llm_cache)))
        llm = ChatOllama(
            model=resolved,
            base_url=OLLAMA_BASE_URL,
            temperature=0,
            num_ctx=num_ctx,
            num_predict=NUM_PREDICT,
            keep_alive="10m",
        )
        _llm_cache[key] = llm.with_structured_output(
            PaperAnalysis, method="json_schema", include_raw=True
        )
    return resolved, _llm_cache[key]