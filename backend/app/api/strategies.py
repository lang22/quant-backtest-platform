from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from datetime import date
from pydantic import BaseModel, Field
from typing import Literal
from app.models.strategy import (
    Strategy, StrategyCreate, BacktestConfig, BacktestResult, BacktestSummary,
    Indicator, SignalRule, RiskConfig
)
from app import storage

# 创建一个新的回测请求模型（不需要strategy_id）
class BacktestRequest(BaseModel):
    """回测请求（从URL获取strategy_id）"""
    name: Optional[str] = Field(default=None, description="回测名称")
    universe: List[str] = Field(..., description="股票池")
    start_date: date = Field(..., description="开始日期")
    end_date: date = Field(..., description="结束日期")
    initial_capital: float = Field(default=100000, ge=1000, description="初始资金")
    override_indicators: Optional[List[Indicator]] = Field(default=None, description="覆盖技术指标")
    override_signals: Optional[List[SignalRule]] = Field(default=None, description="覆盖信号规则")
    override_risk: Optional[RiskConfig] = Field(default=None, description="覆盖风险管理")
    data_source: Literal["mock", "akshare"] = Field(default="mock", description="数据源")
    commission_rate: float = Field(default=0.0003, ge=0, description="手续费率")
    slippage: float = Field(default=0.001, ge=0, description="滑点")

router = APIRouter(prefix="/strategies", tags=["strategies"])


@router.post("/", response_model=Strategy)
def create_strategy(strategy: StrategyCreate):
    """创建策略"""
    import uuid
    from datetime import datetime
    
    strategy_id = str(uuid.uuid4())[:8]
    
    db_strategy = Strategy(
        id=strategy_id,
        **strategy.model_dump(),
        created_at=datetime.now(),
        updated_at=datetime.now()
    )
    
    # 保存到数据库
    storage.save_strategy(db_strategy.model_dump())
    return db_strategy


@router.get("/", response_model=List[Strategy])
def list_strategies(
    category: Optional[str] = None,
    active_only: bool = True
):
    """列出所有策略"""
    strategies = storage.get_all_strategies(category=category, active_only=active_only)
    return [Strategy(**s) for s in strategies]


@router.get("/{strategy_id}", response_model=Strategy)
def get_strategy(strategy_id: str):
    """获取策略详情"""
    strategy = storage.get_strategy(strategy_id)
    if strategy is None:
        raise HTTPException(status_code=404, detail="Strategy not found")
    return Strategy(**strategy)


@router.put("/{strategy_id}", response_model=Strategy)
def update_strategy(strategy_id: str, update: StrategyCreate):
    """更新策略"""
    existing = storage.get_strategy(strategy_id)
    if existing is None:
        raise HTTPException(status_code=404, detail="Strategy not found")
    
    from datetime import datetime
    
    updated = Strategy(
        id=strategy_id,
        **update.model_dump(),
        created_at=existing["created_at"],
        updated_at=datetime.now(),
        backtest_count=existing["backtest_count"]
    )
    
    storage.save_strategy(updated.model_dump())
    return updated


@router.delete("/{strategy_id}")
def delete_strategy(strategy_id: str):
    """删除策略（软删除）"""
    existing = storage.get_strategy(strategy_id)
    if existing is None:
        raise HTTPException(status_code=404, detail="Strategy not found")
    
    storage.delete_strategy(strategy_id)
    return {"message": "Strategy deactivated"}


@router.post("/{strategy_id}/backtest", response_model=BacktestResult)
def run_backtest(strategy_id: str, request: BacktestRequest):
    """基于策略运行回测"""
    strategy_data = storage.get_strategy(strategy_id)
    if strategy_data is None:
        raise HTTPException(status_code=404, detail="Strategy not found")
    
    strategy = Strategy(**strategy_data)
    
    # 更新回测计数
    strategy.backtest_count += 1
    storage.save_strategy(strategy.model_dump())
    
    # 构造BacktestConfig（添加strategy_id）
    config = BacktestConfig(
        strategy_id=strategy_id,
        name=request.name,
        universe=request.universe,
        start_date=request.start_date,
        end_date=request.end_date,
        initial_capital=request.initial_capital,
        override_indicators=request.override_indicators,
        override_signals=request.override_signals,
        override_risk=request.override_risk,
        data_source=request.data_source,
        commission_rate=request.commission_rate,
        slippage=request.slippage
    )
    
    # 这里调用回测引擎
    from app.services.backtest import BacktestEngine
    
    engine = BacktestEngine(strategy, config)
    result = engine.run()
    
    # 存储结果到数据库
    storage.save_backtest(result.model_dump())
    
    return result


@router.get("/{strategy_id}/backtests", response_model=List[BacktestSummary])
def get_strategy_backtests(strategy_id: str):
    """获取策略的所有回测记录"""
    strategy_data = storage.get_strategy(strategy_id)
    if strategy_data is None:
        raise HTTPException(status_code=404, detail="Strategy not found")
    
    backtests = storage.get_strategy_backtests(strategy_id)
    
    results = [
        BacktestSummary(
            id=b["id"],
            strategy_id=b["strategy_id"],
            strategy_name=b["strategy_name"],
            name=b["config"].get("name") or f"回测 #{b['id']}",
            start_date=b["config"]["start_date"],
            end_date=b["config"]["end_date"],
            total_return=b["metrics"]["total_return"] if b.get("metrics") else 0,
            sharpe_ratio=b["metrics"]["sharpe_ratio"] if b.get("metrics") else 0,
            max_drawdown=b["metrics"]["max_drawdown"] if b.get("metrics") else 0,
            status=b["status"],
            created_at=b["created_at"]
        )
        for b in backtests
    ]
    
    return results
