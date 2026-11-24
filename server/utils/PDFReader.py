from fastapi import HTTPException, UploadFile

MAX_PDF_BYTES = 30 * 1024 * 1024

async def _read_pdf(file: UploadFile) -> bytes:
    name = file.filename or ""
    if not name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    chunks = []
    total = 0
    while chunk := await file.read(1024 * 1024):
        total += len(chunk)
        if total > MAX_PDF_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"PDF enviado foi maior que {MAX_PDF_BYTES // (1024 * 1024)} MB.",
            )
        chunks.append(chunk)

    pdf_bytes = b"".join(chunks)
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    return pdf_bytes