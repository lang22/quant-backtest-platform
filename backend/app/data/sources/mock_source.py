import pandas as pd
from datetime import datetime, timedelta
import numpy as np

class MockDataSource:
    """Mock 数据源，用于测试"""
    
    def get_daily_data(self, symbol: str, start: str, end: str) -> pd.DataFrame:
        """生成模拟股票数据"""
        start_date = datetime.strptime(start, '%Y-%m-%d')
        end_date = datetime.strptime(end, '%Y-%m-%d')
        
        # 生成交易日历
        dates = pd.date_range(start=start_date, end=end_date, freq='B')
        
        # 生成随机价格数据
        np.random.seed(42)  # 固定种子，结果可复现
        initial_price = 10.0
        returns = np.random.normal(0.001, 0.02, len(dates))  # 日均收益 0.1%，波动 2%
        prices = initial_price * (1 + returns).cumprod()
        
        df = pd.DataFrame({
            'open': prices * (1 + np.random.normal(0, 0.005, len(dates))),
            'high': prices * (1 + np.random.normal(0.01, 0.005, len(dates))),
            'low': prices * (1 - np.random.normal(0.01, 0.005, len(dates))),
            'close': prices,
            'volume': np.random.randint(1000000, 10000000, len(dates)),
            'amount': np.random.randint(10000000, 100000000, len(dates)),
            'amplitude': np.random.uniform(0.01, 0.05, len(dates)),
            'pct_change': returns * 100,
            'change_amount': prices * returns,
            'turnover': np.random.uniform(0.01, 0.05, len(dates))
        }, index=dates)
        
        return df
    
    def get_stock_list(self) -> list:
        """返回模拟股票列表"""
        return [
            {'代码': '000001.SZ', '名称': '平安银行'},
            {'代码': '000002.SZ', '名称': '万科A'},
            {'代码': '600000.SH', '名称': '浦发银行'},
        ]
