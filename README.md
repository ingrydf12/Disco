# DISCO

**Disco:** Assistente de Revisão de Literatura Científica Verde Baseado em Orquestração Local de Modelos de Linguagem de Pesos Abertos

## Requisitos

- Embedding database: O usuário pode visualizar o histórico de análises feitas dentro do aplicativo, que será armazenado após finalizar a sessão do usuário ou a criação de uma nova análise, salvando a mais recente antes da criação;
    - Para implementação: https://dezoito.github.io/2025/01/01/embedding-sqlite-in-a-tauri-application.html

## Diferenciais do projeto

- Para a utilização de tokenização e análise dos papéis pelo usuário, a LLM usada precisa da instalação do OLlama. Significa que a IA rodará localmente no hardware do usuário, sendo uma política de privacy-first (Privacidade em primeiro plano) dentro do projeto. 
    - Uma desvantagem é que o desempenho dependerá da máquina do usuário na versão atual do projeto, mesmo que o modelo em questão tenha baixos parâmetros -> mais leve.
    `qwen2.5:7b`

## FAQ

> Preciso instalar as dependências do projeto para rodar?

Não. Você pode usar o produto por meio da instalação do aplicativo (presente nos assets do repositório como .exe); A única coisa que você precisa instalar antes de rodar é o modelo `qwen2.5:7b` por meio do Ollama, o próprio aplicativo mostra o passo a passo ao abrir.

## Referências usadas para realização do projeto

[1] Extract Metadata PDF in Python. Disponível em: https://thepythoncode.com/article/extract-pdf-metadata-in-python. Acesso em: 9 de nov 2026.

[2] Qwen AI Prompting Cheat Sheet. Disponível em: https://1337skills.com/cheatsheets/qwen-prompting/. Acesso em: 10 nov 2026.

[3] Tipos de revisão de literatura. Disponível em: https://www.ip.usp.br/site/biblioteca/revisao-de-literatura/. Acesso em 10 nov 2026.

[4] Ollama Models. Disponível em: https://oneuptime.com/blog/post/2026-02-02-ollama-model-management/view. Acesso em 17 nov 2026.

**Nota**: Esse trabalho tem auxílio de Inteligencia Artificial, Gemini e Maritaca SabIA-5, para otimização de partes do código, apoio e revisão de prompts para eficácia do projeto e auxílio em teste automatizado na parte da API da aplicação. Deepseek-R1 e Gemini Hydrogen foi utilizado para revisão de regras de React como gerenciamento de estados e hooks otimizados para visualização dos grafos com a biblioteca previamente escolhida.