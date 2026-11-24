import httpx
from fastapi import APIRouter

OLLAMA_URL = "http://127.0.0.1:11434"
REQUIRED_MODEL = "qwen2.5:7b"

# utils
def resolve_installed_model(models: list[str], preferred: str = REQUIRED_MODEL) -> str | None:
    if preferred in models:
        return preferred
    prefix = preferred.split(":")[0]
    for m in models:
        if m == f"{prefix}:latest" or m.startswith(f"{prefix}:") or m.startswith(f"{prefix}-"):
            return m
    return None

async def get_active_model(preferred: str = REQUIRED_MODEL) -> str:
    async with httpx.AsyncClient(timeout=2.0) as client:
        res = await client.get(f"{OLLAMA_URL}/api/tags")
        res.raise_for_status()
        models = [m["name"] for m in res.json().get("models", [])]

    resolved = resolve_installed_model(models, preferred)
    if not resolved:
        raise RuntimeError(
            f"Nenhum modelo compatível com '{preferred}' encontrado no Ollama. "
            f"Instalados: {models}"
        )
    return resolved

router = APIRouter()

@router.get("/health")
async def health_check():
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            res = await client.get(f"{OLLAMA_URL}/api/tags")
            res.raise_for_status()
            models = [m["name"] for m in res.json().get("models", [])]
            active_model = resolve_installed_model(models, REQUIRED_MODEL)

            return {
                "api": "online",
                "ollama": "online",
                "model_ready": active_model is not None,
                "required_model": REQUIRED_MODEL,
                "active_model": active_model,
                "available_models": models,
            }
    except Exception:
        return {
            "api": "online",
            "ollama": "offline",
            "model_ready": False,
            "required_model": REQUIRED_MODEL,
            "active_model": None,
            "available_models": [],
        }