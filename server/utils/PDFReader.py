from fastapi import HTTPException, UploadFile

MAX_PDF_BYTES = 30 * 1024 * 1024

async def _read_pdf(file: UploadFile) -> bytes:
    """Valida e lê o upload; erros viram respostas HTTP claras."""
    name = file.filename or ""
    if not name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(pdf_bytes) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"PDF maior que {MAX_PDF_BYTES // (1024 * 1024)} MB.",
        )
    return pdf_bytes
