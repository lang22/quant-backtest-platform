from abc import ABC, abstractmethod
from typing import Optional
import pandas as pd

class DataSource(ABC):
    @abstractmethod
    def get_daily_data(self, symbol: str, start: str, end: str) -> pd.DataFrame:
        """获取日线数据"""
        pass
    
    @abstractmethod
    def get_stock_list(self) -> list:
        """获取股票列表"""
        pass
