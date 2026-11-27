from fastapi import HTTPException
import httpx

from utils.stream.stream_events import format_sse

def _format_exception_sse(exc: Exception) -> str:
    if isinstance(exc, ValueError):
        return format_sse(
            {
                "status": "error",
                "code": "INVALID_PDF",
                "message": str(exc),
                "action": "Envie um arquivo PDF com camada de texto selecionável (não apenas imagem escaneada).",
            }
        )

    if isinstance(exc, httpx.ReadTimeout):
        return format_sse(
            {
                "status": "error",
                "code": "OLLAMA_TIMEOUT",
                "message": "O modelo local demorou demais para responder.",
                "action": "Verifique se outro modelo pesado está carregado ou tente um artigo menor.",
            }
        )

    if isinstance(exc, HTTPException):
        detail = (
            exc.detail
            if isinstance(exc.detail, dict)
            else {"message": str(exc.detail)}
        )
        return format_sse({"status": "error", **detail})

    msg = str(exc)
    if any(k in msg for k in ("11434", "Connection refused", "ConnectError")):
        return format_sse(
            {
                "status": "error",
                "code": "OLLAMA_OFFLINE",
                "message": "Não foi possível conectar ao Ollama (porta 11434).",
                "action": "Inicie o Ollama neste computador e tente novamente.",
            }
        )

    return format_sse(
        {
            "status": "error",
            "code": "EXTRACTION_ERROR",
            "message": msg or "Ocorreu um erro inesperado durante a extração.",
        }
    )