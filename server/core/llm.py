from langchain_ollama import ChatOllama
from schemas.PaperDetails import PaperAnalysis

llm = ChatOllama(model="qwen2.5:7b", temperature=0.0)

structured_llm = llm.with_structured_output(PaperAnalysis)
