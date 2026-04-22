from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    PROJECT_NAME: str = "Quant Backtest Platform"
    VERSION: str = "0.1.0"
    DATABASE_URL: str = "sqlite:///./quant_backtest.db"
    # CORS配置：从环境变量读取，默认为开发环境允许的localhost端口
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]
    # 允许从环境变量覆盖CORS设置（逗号分隔的域名列表）
    CORS_ORIGINS_ENV: str = os.getenv("CORS_ORIGINS", "")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # 如果环境变量设置了CORS_ORIGINS，则使用环境变量的值
        if self.CORS_ORIGINS_ENV:
            self.CORS_ORIGINS = [origin.strip() for origin in self.CORS_ORIGINS_ENV.split(",")]


settings = Settings()
