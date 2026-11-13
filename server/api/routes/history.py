from fastapi import APIRouter

router = APIRouter()

@router.get("/history", response_model=HistoryResponse)
async def get_analysis_history():
    return ""
