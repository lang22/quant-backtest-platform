from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from datetime import date, datetime


class StockInfo(BaseModel):
    """股票基本信息"""
    symbol: str = Field(..., description="股票代码，如 000001.SZ")
    name: str = Field(..., description="股票名称")
    exchange: Literal["SZ", "SH", "BJ"] = Field(..., description="交易所")
    industry: Optional[str] = Field(default=None)
    market_cap: Optional[float] = Field(default=None, description="市值")


class StockPrice(BaseModel):
    """股票价格数据"""
    date: date
    open: float
    high: float
    low: float
    close: float
    volume: int
    amount: float
    
    # 衍生指标
    change_pct: Optional[float] = Field(default=None, description="涨跌幅")
    ma5: Optional[float] = Field(default=None)
    ma10: Optional[float] = Field(default=None)
    ma20: Optional[float] = Field(default=None)
    ma60: Optional[float] = Field(default=None)


class MarketIndex(BaseModel):
    """市场指数数据"""
    date: date
    symbol: str = Field(..., description="指数代码，如 000300.SH")
    name: str = Field(..., description="指数名称")
    close: float
    change_pct: float


class DataQueryRequest(BaseModel):
    """数据查询请求"""
    symbols: List[str] = Field(..., description="股票代码列表")
    start_date: date
    end_date: date
    fields: Optional[List[str]] = Field(default=None, description="指定字段")
    adjust: Literal["qfq", "hfq", "none"] = Field(default="qfq", description="复权方式")
