import pandas as pd
import numpy as np
import numexpr
from typing import List, Dict
from datetime import datetime
import uuid
import re

from app.models.strategy import (
    Strategy, BacktestConfig, BacktestResult, BacktestMetrics,
    Trade, DailyPosition
)
from app.data.provider import data_provider


def safe_eval_condition(condition: str, local_dict: Dict) -> bool:
    """
    安全地评估条件表达式，防止代码注入。
    使用 numexpr 执行数学表达式，仅支持基本数学运算和比较运算符。
    """
    # 允许的变量名模式：字母、数字、下划线，必须以字母开头
    valid_name_pattern = re.compile(r'^[a-zA-Z_][a-zA-Z0-9_]*$')
    
    # 提取表达式中的所有变量名
    # 匹配标识符
    variables = set(re.findall(r'[a-zA-Z_][a-zA-Z0-9_]*', condition))
    
    # 检查所有变量是否都在 local_dict 中
    for var in variables:
        if var not in local_dict:
            raise ValueError(f"Unknown variable: {var}")
    
    try:
        # 使用 numexpr 评估表达式，它会自动清理输入
        result = numexpr.evaluate(condition, local_dict)
        return bool(result)
    except Exception as e:
        raise ValueError(f"Failed to evaluate condition: {e}")


class BacktestEngine:
    """回测引擎 - 基于策略配置执行回测"""
    
    def __init__(self, strategy: Strategy, config: BacktestConfig):
        self.strategy = strategy
        self.config = config
        self.cash = config.initial_capital
        self.positions: Dict[str, int] = {}  # symbol -> shares
        self.trades: List[Trade] = []
        self.daily_values: List[DailyPosition] = []
        self.backtest_id = str(uuid.uuid4())[:8]
        
    def run(self) -> BacktestResult:
        """执行回测"""
        start_time = datetime.now()
        
        try:
            # 获取所有股票数据
            all_data = {}
            for symbol in self.config.universe:
                df = data_provider.get_data(
                    symbol, 
                    str(self.config.start_date),
                    str(self.config.end_date),
                    source=self.config.data_source
                )
                all_data[symbol] = self._calculate_indicators(df)
            
            # 按日期遍历
            dates = pd.date_range(self.config.start_date, self.config.end_date, freq='B')
            
            for date in dates:
                # 检查每个股票的交易信号
                for symbol, df in all_data.items():
                    if date not in df.index:
                        continue
                    
                    row = df.loc[date]
                    signal = self._check_signals(row)
                    
                    if signal:
                        self._execute_trade(date, symbol, signal, row['close'])
                
                # 记录每日持仓
                self._record_daily_value(date, all_data)
            
            # 计算绩效指标
            metrics = self._calculate_metrics()
            
            duration = (datetime.now() - start_time).total_seconds()
            
            return BacktestResult(
                id=self.backtest_id,
                strategy_id=self.strategy.id,
                strategy_name=self.strategy.name,
                config=self.config,
                trades=self.trades,
                daily_values=self.daily_values,
                metrics=metrics,
                status="completed",
                created_at=start_time,
                completed_at=datetime.now(),
                duration_seconds=duration
            )
            
        except Exception as e:
            duration = (datetime.now() - start_time).total_seconds()
            
            return BacktestResult(
                id=self.backtest_id,
                strategy_id=self.strategy.id,
                strategy_name=self.strategy.name,
                config=self.config,
                trades=self.trades,
                daily_values=self.daily_values,
                metrics=self._empty_metrics(),
                status="failed",
                error_message=str(e),
                created_at=start_time,
                completed_at=datetime.now(),
                duration_seconds=duration
            )
    
    def _calculate_indicators(self, df: pd.DataFrame) -> pd.DataFrame:
        """计算技术指标"""
        # 使用策略的指标配置，或回测的覆盖配置
        indicators = self.config.override_indicators or self.strategy.indicators
        
        for ind in indicators:
            if ind.type == 'sma':
                df[ind.name] = df['close'].rolling(window=ind.period).mean()
            elif ind.type == 'ema':
                df[ind.name] = df['close'].ewm(span=ind.period).mean()
            elif ind.type == 'rsi':
                delta = df['close'].diff()
                gain = (delta.where(delta > 0, 0)).rolling(window=ind.period).mean()
                loss = (-delta.where(delta < 0, 0)).rolling(window=ind.period).mean()
                # RSI除零保护：当loss为0时，RSI为100
                rs = gain / loss if loss != 0 else float('inf')
                df[ind.name] = 100 - (100 / (1 + rs)) if rs != float('inf') else 100
        
        return df
    
    def _check_signals(self, row: pd.Series) -> str:
        """检查交易信号"""
        # 使用策略的信号配置，或回测的覆盖配置
        signals = self.config.override_signals or self.strategy.signals
        
        for signal in signals:
            try:
                # 安全地评估条件表达式
                local_dict = row.to_dict()
                if safe_eval_condition(signal.condition, local_dict):
                    return signal.action
            except Exception as e:
                # 条件评估失败，跳过
                continue
        return None
    
    def _execute_trade(self, date, symbol: str, action: str, price: float):
        """执行交易"""
        # 使用策略的风险配置，或回测的覆盖配置
        risk_config = self.config.override_risk or self.strategy.risk_management
        
        # 计算交易成本
        commission_rate = self.config.commission_rate or 0.0003
        slippage = self.config.slippage or 0.001
        
        if action == 'buy':
            # 计算可买入金额
            max_position_value = self.cash * risk_config.max_position
            max_single_stock = self.config.initial_capital * risk_config.max_position_per_stock
            
            current_value = self.positions.get(symbol, 0) * price
            available = min(max_position_value, max_single_stock - current_value)
            
            if available <= 0:
                return
            
            # 考虑滑点
            executed_price = price * (1 + slippage)
            shares = int(available / executed_price / 100) * 100
            
            if shares > 0:
                amount = shares * executed_price
                commission = amount * commission_rate
                total_cost = amount + commission
                
                if total_cost <= self.cash:
                    self.cash -= total_cost
                    self.positions[symbol] = self.positions.get(symbol, 0) + shares
                    
                    self.trades.append(Trade(
                        date=date,
                        symbol=symbol,
                        action='buy',
                        price=executed_price,
                        shares=shares,
                        amount=amount,
                        commission=commission,
                        reason='signal'
                    ))
        
        elif action == 'sell':
            shares = self.positions.get(symbol, 0)
            if shares > 0:
                # 考虑滑点
                executed_price = price * (1 - slippage)
                amount = shares * executed_price
                commission = amount * commission_rate
                net_amount = amount - commission
                
                self.cash += net_amount
                self.positions[symbol] = 0
                
                self.trades.append(Trade(
                    date=date,
                    symbol=symbol,
                    action='sell',
                    price=executed_price,
                    shares=shares,
                    amount=amount,
                    commission=commission,
                    reason='signal'
                ))
    
    def _record_daily_value(self, date, all_data: dict):
        """记录每日持仓价值"""
        positions_value = {}
        total_position_value = 0
        
        for symbol, shares in self.positions.items():
            if shares > 0 and symbol in all_data:
                if date in all_data[symbol].index:
                    price = all_data[symbol].loc[date, 'close']
                    value = shares * price
                    positions_value[symbol] = {
                        'shares': shares,
                        'price': price,
                        'value': value
                    }
                    total_position_value += value
        
        total_value = self.cash + total_position_value
        
        # 计算日收益率
        daily_return = 0
        if self.daily_values:
            prev_value = self.daily_values[-1].total_value
            if prev_value > 0:
                daily_return = (total_value - prev_value) / prev_value
        
        self.daily_values.append(DailyPosition(
            date=date,
            cash=self.cash,
            positions=positions_value,
            total_value=total_value,
            daily_return=daily_return
        ))
    
    def _calculate_metrics(self) -> BacktestMetrics:
        """计算回测绩效指标"""
        if not self.daily_values:
            return self._empty_metrics()
        
        values = [dv.total_value for dv in self.daily_values]
        dates = [dv.date for dv in self.daily_values]
        initial = self.config.initial_capital
        
        # 总收益率
        total_return = (values[-1] - initial) / initial
        
        # 年化收益率
        days = (dates[-1] - dates[0]).days
        if days > 0:
            annual_return = (1 + total_return) ** (365 / days) - 1
        else:
            annual_return = 0
        
        # 日收益率序列
        returns = pd.Series(values).pct_change().dropna()
        
        # 夏普比率 (假设无风险利率 3%)
        if len(returns) > 1 and returns.std() > 0:
            excess_returns = returns - 0.03 / 252
            sharpe_ratio = excess_returns.mean() / returns.std() * np.sqrt(252)
        else:
            sharpe_ratio = 0
        
        # 最大回撤
        cummax = pd.Series(values).cummax()
        drawdown = (pd.Series(values) - cummax) / cummax
        max_drawdown = drawdown.min()
        
        # 波动率
        volatility = returns.std() * np.sqrt(252) if len(returns) > 1 else 0
        
        # 交易统计
        total_trades = len(self.trades)
        winning_trades = len([t for t in self.trades if t.action == 'sell' and t.amount > 0])
        
        return BacktestMetrics(
            total_return=round(total_return, 4),
            annual_return=round(annual_return, 4),
            sharpe_ratio=round(sharpe_ratio, 4),
            max_drawdown=round(max_drawdown, 4),
            volatility=round(volatility, 4),
            win_rate=round(winning_trades / total_trades, 4) if total_trades > 0 else 0,
            profit_factor=0,  # 需要计算
            calmar_ratio=round(annual_return / abs(max_drawdown), 4) if max_drawdown != 0 else 0,
            total_trades=total_trades,
            winning_trades=winning_trades,
            losing_trades=total_trades - winning_trades
        )
    
    def _empty_metrics(self) -> BacktestMetrics:
        """空指标"""
        return BacktestMetrics(
            total_return=0,
            annual_return=0,
            sharpe_ratio=0,
            max_drawdown=0,
            volatility=0,
            win_rate=0,
            profit_factor=0,
            calmar_ratio=0,
            total_trades=0,
            winning_trades=0,
            losing_trades=0
        )
