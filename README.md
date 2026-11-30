# DISCO

**Disco:** Assistente de Revisão de Literatura Científica Verde Baseado em Orquestração Local de Modelos de Linguagem de Pesos Abertos

## Requisitos da máquina de uso

Nota: Com base em testes de usabilidade com cinco participantes com hardwares diversos.

**Ideal (resposta fluida)**

- GPU dedicada com 8 GB de VRAM ou mais
- 16 GB de RAM
- ~6 GB livres em SSD para o modelo padrão Qwen2.5:7b

**Mínimo (funciona, porém mais lento)**

- 16 GB de RAM, rodando apenas na CPU
- ~6 GB livres em disco

## Requisitos

- Embedding database: O usuário pode visualizar o histórico de análises feitas dentro do aplicativo, que será armazenado após finalizar a sessão do usuário ou a criação de uma nova análise, salvando a mais recente antes da criação;
  - Para implementação: https://dezoito.github.io/2025/01/01/embedding-sqlite-in-a-tauri-application.html

## Diferenciais do projeto

- Para a utilização de tokenização e análise dos papéis pelo usuário, a LLM usada precisa da instalação do OLlama. Significa que a IA rodará localmente no hardware do usuário, sendo uma política de privacy-first (Privacidade em primeiro plano) dentro do projeto.
  - Uma desvantagem é que o desempenho dependerá da máquina do usuário na versão atual do projeto, mesmo que o modelo em questão tenha baixos parâmetros -> mais leve.
    `qwen2.5:7b`
  - Se o usuário possuir outro modelo de linguagem ou deseja escolher outro modelo, é permitido pelo sistema, bastando apenas estar com o Ollama aberto para a detecção de modelos presentes na máquina.

## FAQ

> Preciso instalar as dependências do projeto para rodar?

Não. Você pode usar o produto por meio da instalação do aplicativo (presente nos assets do repositório como .exe); A única coisa que você precisa instalar antes de rodar é o modelo `qwen2.5:7b` por meio do Ollama, caso você não tenha nenhum modelo. O próprio aplicativo do Disco mostra o passo a passo do que fazer para funcionar plenamente.

## Referências usadas para realização do projeto

Extract Metadata PDF in Python. Disponível em: https://thepythoncode.com/article/extract-pdf-metadata-in-python. Acesso em: 9 de nov 2026.

Qwen AI Prompting Cheat Sheet. Disponível em: https://1337skills.com/cheatsheets/qwen-prompting/. Acesso em: 10 nov 2026.

Tipos de revisão de literatura. Disponível em: https://www.ip.usp.br/site/biblioteca/revisao-de-literatura/. Acesso em 10 nov 2026.

Ollama Models. Disponível em: https://oneuptime.com/blog/post/2026-02-02-ollama-model-management/view. Acesso em 17 nov 2026.

BASILI, Victor R.; CALDIERA, Gianluigi; ROMBACH, H. Dieter. The goal question
metric approach. In: MARCINIAK, John J. (ed.). Encyclopedia of Software Engineering.
New York: John Wiley & Sons, 1994. p. 528-532.

GITHUB. Choose an open source license. Disponível em: https://choosealicense.com/.
Acesso em: 24 nov. 2026.

GREEN SOFTWARE FOUNDATION. Green Software Pattern. San Francisco: Linux
Foundation, 2025. Disponível em: https://patterns.greensoftware.foundation/. Acesso em:
15 nov. 2026.

**Nota**: Esse trabalho tem auxílio de Inteligencia Artificial, Gemini e Maritaca SabIA-5, para otimização de partes do código, apoio e revisão de prompts para eficácia do projeto e auxílio em teste automatizado na parte da API da aplicação. Deepseek-R1 e Gemini Hydrogen foi utilizado para revisão de regras de React como gerenciamento de estados e hooks otimizados para visualização dos grafos com a biblioteca previamente escolhida. O Claude Sonnet 5.5 foi utilizado exclusivamente para apoiar na resolução de problemas críticos no módulo de extração de arquivo e na distribuição do binário final encontrados em testes de estresse do sistema, tendo todo o conteúdo sido analisado e validado criticamente pela autora.

# Licença

Este projeto está licenciado pela PolyForm Noncommercial License 1.0.0.