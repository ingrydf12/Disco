# Geracao do binário da API e empacotamento

**Requisito:** pyinstaller

## O que esses comandos farao?

- Gerar a pasta .dist com o executável único da API, já com o target respectivo e arquitetura.
- Adiciona migrations (.db), servidor (unicorn) e tipagens (pydantic)
- Comandos para windows mover os arquivos gerados na API para a pasta de binários a serem embutidos junto com o client (front)

```bash
# instalador windows
pyinstaller --onefile --clean --name disco-robot-api-x86_64-pc-windows-msvc `
  --add-data "migrations/*.sql;migrations" `
  --collect-all uvicorn `
  --collect-all fastapi `
  --collect-all pydantic `
  main.py

# instalador linux
pyinstaller --onefile --clean --name disco-robot-api-x86_64-unknown-linux-gnu `
  --add-data "migrations/*.sql:migrations" `
  --collect-all uvicorn `
  --collect-all fastapi `
  --collect-all pydantic `
  main.py

Move-Item -Force dist\disco-robot-api-x86_64-pc-windows-msvc.exe ..\client\src-tauri\binaries\disco-robot-api-x86_64-pc-windows-msvc.exe
Move-Item -Force dist\disco-robot-api-x86_64-unknown-linux-gnu.exe ..\client\src-tauri\binaries\disco-robot-api-x86_64-unknown-linux-gnu
```

- Depois de mover os arquivos corretamente para a pasta `src-tauri/binaries`, falta apenas buildar o client da aplicação. (formato executável, pelo Tauri)

## No client:

- pnpm run build:app

FINAL BUNDLE: ``client/src-tauri/target/release/bundle/nsis/Disco.1.0_x64-setup.exe``