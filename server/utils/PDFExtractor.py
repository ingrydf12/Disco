import pymupdf
from fastapi import HTTPException

def extract_text_from_pdf_bytes(pdf_bytes: bytes, max_pages: int = 5) -> str:
    try:
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
        text = ""
        
        for page_num in range(min(len(doc), max_pages)):
            text += doc[page_num].get_text() + "\n"
            
        return text.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse PDF file: {str(e)}")