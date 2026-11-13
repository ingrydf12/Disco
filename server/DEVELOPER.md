# Geracao do binário da API e empacotamento

**Requisito:** pyinstaller

``pyinstaller --onedir --name nekolabs-api main.py`` para gerar a pasta `dist/nekolabs-api` com executável do servidor.

Após a geração, coloque em ``src-tauri/binaries/neko-api-<target-triple>`` (Tauri exige o sufixo do target) que está na parte de client.