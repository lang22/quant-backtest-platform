from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from datetime import date

class Indicator(BaseModel):
    name: str = Field(..., description="指标名称")
    type: Literal["sma", "ema", "rsi", "macd"] = Field(..., description="指标类型")
    period: int = Field(..., ge=1, le=200, description="周期")

class Signal(BaseModel):
    condition: str = Field(..., description="条件表达式，如 'ma5 > ma20'")
    action: Literal["buy", "sell"] = Field(..., description="交易动作")
    weight: float = Field(default=1.0, ge=0, le=1, description="仓位权重")

class RiskManagement(BaseModel):
    max_position: float = Field(default=1.0, ge=0, le=1, description="最大仓位比例")
    stop_loss: Optional[float] = Field(default=None, ge=0, le=1, description="止损比例")
    take_profit: Optional[float] = Field(default=None, ge=0, le=1, description="止盈比例")

class StrategyConfig(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None)
    universe: List[str] = Field(..., description="股票池，如 ['000001.SZ', '000002.SZ']")
    start_date: date
    end_date: date
    initial_capital: float = Field(default=100000, ge=1000)
    indicators: List[Indicator] = Field(default=[])
    signals: List[Signal] = Field(default=[])
    risk_management: RiskManagement = Field(default_factory=RiskManagement)
