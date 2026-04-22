from fastapi import APIRouter, HTTPException
from typing import List
from app.models.strategy import StrategyConfig

router = APIRouter(prefix="/strategies", tags=["strategies"])

# 内存存储，后续换数据库
strategies_db: dict = {}

@router.post("/", response_model=StrategyConfig)
def create_strategy(config: StrategyConfig):
    """创建策略"""
    strategies_db[config.name] = config
    return config

@router.get("/", response_model=List[StrategyConfig])
def list_strategies():
    """列出所有策略"""
    return list(strategies_db.values())

@router.get("/{name}", response_model=StrategyConfig)
def get_strategy(name: str):
    """获取策略详情"""
    if name not in strategies_db:
        raise HTTPException(status_code=404, detail="Strategy not found")
    return strategies_db[name]

@router.delete("/{name}")
def delete_strategy(name: str):
    """删除策略"""
    if name not in strategies_db:
        raise HTTPException(status_code=404, detail="Strategy not found")
    del strategies_db[name]
    return {"message": "Strategy deleted"}
