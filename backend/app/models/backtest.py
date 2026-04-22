from pydantic import BaseModel
from typing import List, Dict
from datetime import date

class Trade(BaseModel):
    date: date
    symbol: str
    action: str  # buy/sell
    price: float
    shares: int
    amount: float

class DailyPosition(BaseModel):
    date: date
    cash: float
    positions: Dict[str, dict]  # symbol -> {shares, value, weight}
    total_value: float

class BacktestResult(BaseModel):
    strategy_name: str
    start_date: date
    end_date: date
    initial_capital: float
    final_value: float
    total_return: float
    annual_return: float
    sharpe_ratio: float
    max_drawdown: float
    trades: List[Trade]
    daily_values: List[DailyPosition]
