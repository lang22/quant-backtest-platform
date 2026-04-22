import pandas as pd
import numpy as np
from typing import List
from app.models.backtest import DailyPosition

def calculate_metrics(daily_values: List[DailyPosition], initial_capital: float) -> dict:
    """计算回测绩效指标"""
    if not daily_values:
        return {
            'total_return': 0,
            'annual_return': 0,
            'sharpe_ratio': 0,
            'max_drawdown': 0
        }
    
    values = [dv.total_value for dv in daily_values]
    dates = [dv.date for dv in daily_values]
    
    # 总收益率
    total_return = (values[-1] - initial_capital) / initial_capital
    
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
    
    return {
        'total_return': round(total_return, 4),
        'annual_return': round(annual_return, 4),
        'sharpe_ratio': round(sharpe_ratio, 4),
        'max_drawdown': round(max_drawdown, 4)
    }
