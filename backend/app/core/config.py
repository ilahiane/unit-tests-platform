from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Unit Tests Platform"
    ENV: str = "dev"

    # ✅ IMPORTANT: string + quotes
    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/unit_tests"

    # ✅ IMPORTANT: ton frontend Vite
    FRONTEND_ORIGIN: str = "http://localhost:5173"

    JWT_ISSUER: str = "unit-tests-platform"
    JWT_AUDIENCE: str = "unit-tests-platform"

    # Mets une vraie valeur ensuite
    JWT_ACCESS_SECRET: str = "change_me_access_secret"
    JWT_REFRESH_SECRET: str = "change_me_refresh_secret"

    JWT_ACCESS_TTL_MIN: int = 60
    JWT_REFRESH_TTL_DAYS: int = 7


    UPLOAD_DIR: str = "./uploads"

    # ✅ charge aussi les variables depuis un fichier .env (si tu veux)
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()

