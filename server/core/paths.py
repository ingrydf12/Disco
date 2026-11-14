import os, sys
from pathlib import Path

APP_NAME = "Nekolabs"

# DB.ARCH: gera uma pasta exclusiva do app no Users/USUARIO/AppData/Local/Nekolabs
# Lá fica armazenado o .db do aplicativo com extracoes ja feitas (papeis) e historico
# Assim, quando o usuario abrir o aplicativo, ele puxa o database existente e popula com os dados no front
def app_data_dir() -> Path:
    if sys.platform == "win32":
        base = Path(os.environ["LOCALAPPDATA"])
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support"
    else:
        base = Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local/share"))
    d = base / APP_NAME
    d.mkdir(parents=True, exist_ok=True)
    return d

DB_PATH = app_data_dir() / "nekolabs.db"

def migrations_dir() -> Path:
    base = getattr(sys, "_MEIPASS", None)
    if base:
        return Path(base) / "migrations"
    return Path(__file__).resolve().parent.parent / "migrations"