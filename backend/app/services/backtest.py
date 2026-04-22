import pandas as pd
import numpy as np
from typing import List, Dict
from datetime import datetime
from app.models.strategy import StrategyConfig
from app.models.backtest import BacktestResult, Trade, DailyPosition
from app.data.provider import data_provider

class BacktestEngine:
    def __init__(self, config: StrategyConfig):
        self.config = config
        self.cash = config.initial_capital
        self.positions: Dict[str, int] = {}  # symbol -> shares
        self.trades: List[Trade] = []
        self.daily_values: List[DailyPosition] = []
    
    def run(self) -> BacktestResult:
        """执行回测"""
        # 获取所有股票数据
        all_data = {}
        for symbol in self.config.universe:
            df = data_provider.get_data(
                symbol, 
                str(self.config.start_date),
                str(self.config.end_date)
            )
            all_data[symbol] = self._calculate_indicators(df)
        
        # 按日期遍历
        dates = pd.date_range(self.config.start_date, self.config.end_date, freq='B')
        
        for date in dates:
            date_str = date.strftime('%Y-%m-%d')
            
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
        from .analytics import calculate_metrics
        metrics = calculate_metrics(self.daily_values, self.config.initial_capital)
        
        return BacktestResult(
            strategy_name=self.config.name,
            start_date=self.config.start_date,
            end_date=self.config.end_date,
            initial_capital=self.config.initial_capital,
            final_value=self.daily_values[-1].total_value if self.daily_values else self.config.initial_capital,
            total_return=metrics['total_return'],
            annual_return=metrics['annual_return'],
            sharpe_ratio=metrics['sharpe_ratio'],
            max_drawdown=metrics['max_drawdown'],
            trades=self.trades,
            daily_values=self.daily_values
        )
    
    def _calculate_indicators(self, df: pd.DataFrame) -> pd.DataFrame:
        """计算技术指标"""
        for ind in self.config.indicators:
            if ind.type == 'sma':
                df[ind.name] = df['close'].rolling(window=ind.period).mean()
            elif ind.type == 'ema':
                df[ind.name] = df['close'].ewm(span=ind.period).mean()
        return df
    
    def _check_signals(self, row: pd.Series) -> str:
        """检查交易信号"""
        for signal in self.config.signals:
            try:
                if eval(signal.condition, {}, row.to_dict()):
                    return signal.action
            except:
                continue
        return None
    
    def _execute_trade(self, date, symbol: str, action: str, price: float):
        """执行交易"""
        if action == 'buy':
            max_amount = self.cash * self.config.risk_management.max_position
            shares = int(max_amount / price / 100) * 100
            
            if shares > 0:
                amount = shares * price
                self.cash -= amount
                self.positions[symbol] = self.positions.get(symbol, 0) + shares
                
                self.trades.append(Trade(
                    date=date,
                    symbol=symbol,
                    action='buy',
                    price=price,
                    shares=shares,
                    amount=amount
                ))
        
        elif action == 'sell':
            shares = self.positions.get(symbol, 0)
            if shares > 0:
                amount = shares * price
                self.cash += amount
                self.positions[symbol] = 0
                
                self.trades.append(Trade(
                    date=date,
                    symbol=symbol,
                    action='sell',
                    price=price,
                    shares=shares,
                    amount=amount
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
        
        self.daily_values.append(DailyPosition(
            date=date,
            cash=self.cash,
            positions=positions_value,
            total_value=total_value
        ))
