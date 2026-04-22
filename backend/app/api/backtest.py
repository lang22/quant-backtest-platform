from fastapi import APIRouter, BackgroundTasks, HTTPException
from app.models.strategy import StrategyConfig
from app.models.backtest import BacktestResult
from app.services.backtest import BacktestEngine

router = APIRouter(prefix="/backtest", tags=["backtest"])

# 存储回测结果
backtest_results: dict = {}

@router.post("/run", response_model=BacktestResult)
def run_backtest(config: StrategyConfig):
    """执行回测"""
    try:
        engine = BacktestEngine(config)
        result = engine.run()
        backtest_results[config.name] = result
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/results/{strategy_name}", response_model=BacktestResult)
def get_result(strategy_name: str):
    """获取回测结果"""
    if strategy_name not in backtest_results:
        raise HTTPException(status_code=404, detail="Backtest result not found")
    return backtest_results[strategy_name]
