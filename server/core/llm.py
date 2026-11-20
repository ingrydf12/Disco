from langchain_ollama import ChatOllama
from schemas.PaperDetails import PaperAnalysis

# agent = ChatOllama(model="deepseek-r1:7b", temperature=0.0)
llm = ChatOllama(
    model="qwen2.5:7b",
    temperature=0.0,
    num_ctx=8192,
)

structured_llm = llm.with_structured_output(
    PaperAnalysis,
    method="json_schema",
)
