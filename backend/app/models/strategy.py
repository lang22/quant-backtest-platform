from pydantic import BaseModel, Field
from typing import List, Optional, Literal
from datetime import date, datetime


class Indicator(BaseModel):
    """技术指标定义"""
    name: str = Field(..., description="指标名称，如 ma5")
    type: Literal["sma", "ema", "rsi", "macd", "bollinger"] = Field(..., description="指标类型")
    period: int = Field(..., ge=1, le=500, description="周期")
    params: Optional[dict] = Field(default=None, description="额外参数，如标准差倍数")


class SignalRule(BaseModel):
    """交易信号规则"""
    name: str = Field(..., description="规则名称")
    condition: str = Field(..., description="条件表达式，如 'close > ma5 and close > ma20'")
    action: Literal["buy", "sell", "hold"] = Field(..., description="交易动作")
    weight: float = Field(default=1.0, ge=0, le=1, description="信号权重")


class RiskConfig(BaseModel):
    """风险管理配置"""
    max_position: float = Field(default=0.95, ge=0, le=1, description="最大仓位比例")
    max_position_per_stock: float = Field(default=0.3, ge=0, le=1, description="单只股票最大仓位")
    stop_loss: Optional[float] = Field(default=0.08, ge=0, le=1, description="止损比例")
    take_profit: Optional[float] = Field(default=0.15, ge=0, le=1, description="止盈比例")
    max_drawdown_limit: Optional[float] = Field(default=0.2, ge=0, le=1, description="最大回撤限制")


class StrategyBase(BaseModel):
    """策略基础信息"""
    name: str = Field(..., min_length=1, max_length=100, description="策略名称")
    description: Optional[str] = Field(default=None, description="策略描述")
    category: Literal["trend", "mean_reversion", "momentum", "custom"] = Field(
        default="custom", description="策略类别"
    )
    tags: List[str] = Field(default=[], description="标签")


class StrategyCreate(StrategyBase):
    """创建策略请求"""
    indicators: List[Indicator] = Field(default=[], description="技术指标列表")
    signals: List[SignalRule] = Field(default=[], description="交易信号规则")
    risk_management: RiskConfig = Field(default_factory=RiskConfig)


class Strategy(StrategyBase):
    """策略实体（存储在数据库）"""
    id: str = Field(..., description="策略ID")
    indicators: List[Indicator] = Field(default=[], description="技术指标列表")
    signals: List[SignalRule] = Field(default=[], description="交易信号规则")
    risk_management: RiskConfig = Field(default_factory=RiskConfig)
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)
    backtest_count: int = Field(default=0, description="回测次数")
    is_active: bool = Field(default=True)


class BacktestConfig(BaseModel):
    """回测配置（基于策略，但可覆盖参数）"""
    strategy_id: str = Field(..., description="关联的策略ID")
    name: Optional[str] = Field(default=None, description="回测名称，默认自动生成")
    
    # 可覆盖的策略参数
    universe: List[str] = Field(..., description="股票池，如 ['000001.SZ', '000002.SZ']")
    start_date: date = Field(..., description="开始日期")
    end_date: date = Field(..., description="结束日期")
    initial_capital: float = Field(default=100000, ge=1000, description="初始资金")
    
    # 可选覆盖策略的参数
    override_indicators: Optional[List[Indicator]] = Field(default=None, description="覆盖技术指标")
    override_signals: Optional[List[SignalRule]] = Field(default=None, description="覆盖信号规则")
    override_risk: Optional[RiskConfig] = Field(default=None, description="覆盖风险管理")
    
    # 回测控制
    data_source: Literal["mock", "akshare"] = Field(default="mock", description="数据源")
    commission_rate: float = Field(default=0.0003, ge=0, description="手续费率")
    slippage: float = Field(default=0.001, ge=0, description="滑点")


class Trade(BaseModel):
    """交易记录"""
    date: date
    symbol: str
    action: Literal["buy", "sell"]
    price: float
    shares: int
    amount: float
    commission: float
    reason: str = Field(default="", description="交易原因/信号")


class DailyPosition(BaseModel):
    """每日持仓"""
    date: date
    cash: float
    positions: dict = Field(default={}, description="持仓详情 {symbol: {shares, price, value}}")
    total_value: float
    daily_return: float = Field(default=0, description="日收益率")
    benchmark_value: Optional[float] = Field(default=None, description="基准价值（如沪深300）")


class BacktestMetrics(BaseModel):
    """回测绩效指标"""
    total_return: float = Field(..., description="总收益率")
    annual_return: float = Field(..., description="年化收益率")
    sharpe_ratio: float = Field(..., description="夏普比率")
    max_drawdown: float = Field(..., description="最大回撤")
    volatility: float = Field(..., description="年化波动率")
    win_rate: float = Field(..., description="胜率")
    profit_factor: float = Field(..., description="盈亏比")
    calmar_ratio: float = Field(..., description="卡玛比率")
    
    # 对比基准
    benchmark_return: Optional[float] = Field(default=None)
    alpha: Optional[float] = Field(default=None)
    beta: Optional[float] = Field(default=None)
    
    # 交易统计
    total_trades: int = Field(default=0)
    winning_trades: int = Field(default=0)
    losing_trades: int = Field(default=0)
    avg_trade_return: float = Field(default=0)
    max_single_win: float = Field(default=0)
    max_single_loss: float = Field(default=0)


class BacktestResult(BaseModel):
    """回测结果"""
    id: str = Field(..., description="回测ID")
    strategy_id: str = Field(..., description="策略ID")
    strategy_name: str = Field(..., description="策略名称")
    config: BacktestConfig = Field(..., description="回测配置")
    
    # 结果数据
    trades: List[Trade] = Field(default=[])
    daily_values: List[DailyPosition] = Field(default=[])
    metrics: BacktestMetrics = Field(...)
    
    # 元信息
    status: Literal["running", "completed", "failed"] = Field(default="running")
    error_message: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.now)
    completed_at: Optional[datetime] = Field(default=None)
    duration_seconds: Optional[float] = Field(default=None)


class BacktestSummary(BaseModel):
    """回测摘要（列表展示用）"""
    id: str
    strategy_id: str
    strategy_name: str
    name: str
    start_date: date
    end_date: date
    total_return: float
    sharpe_ratio: float
    max_drawdown: float
    status: str
    created_at: datetime
