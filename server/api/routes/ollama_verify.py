import httpx
import os
from fastapi import APIRouter

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
DEFAULT_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")

router = APIRouter()

# utils
async def list_installed_models() -> list[str]:
    """Retorna a lista de modelos de chat/geração instalados no Ollama."""
    async with httpx.AsyncClient(timeout=2.0) as client:
        res = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
        res.raise_for_status()
        models = [m.get("name", "") for m in res.json().get("models", [])]

    return [
        m for m in models 
        if m and "embed" not in m.lower()
    ]

def resolve_installed_model(models: list[str], preferred: str | None = None) -> str | None:
    if not models:
        return None

    target = (preferred or "").strip() or DEFAULT_MODEL
    if target in models:
        return target

    prefix = target.split(":")[0]
    for m in models:
        if m == f"{prefix}:latest" or m.startswith(f"{prefix}:") or m.startswith(f"{prefix}-"):
            return m

    if not preferred:
        return models[0]

    return None

async def get_active_model(preferred: str | None = None) -> str:
    models = await list_installed_models()
    resolved = resolve_installed_model(models, preferred)
    if not resolved:
        target = preferred or DEFAULT_MODEL
        raise RuntimeError(
            f"Nenhum modelo compatível com '{target}' encontrado no Ollama. "
            f"Instalados: {models}"
        )
    return resolved

@router.get("/health")
async def verify_ollama():
    try:
        chat_models = await list_installed_models()
        preferred = resolve_installed_model(chat_models) or (
            chat_models[0] if chat_models else DEFAULT_MODEL
        )

        return {
            "ollama": "online",
            "required_model": preferred,
            "model_ready": len(chat_models) > 0,
            "available_models": chat_models,
        }
    except Exception:
        return {
            "ollama": "offline",
            "required_model": DEFAULT_MODEL,
            "model_ready": False,
            "available_models": [],
        }