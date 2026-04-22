import pandas as pd
from typing import Optional
from .sources.akshare_source import AKShareSource

class DataProvider:
    def __init__(self):
        self.sources = {
            'akshare': AKShareSource(),
        }
        self._cache = {}
    
    def get_data(self, symbol: str, start: str, end: str, 
                 source: str = 'akshare') -> pd.DataFrame:
        """统一数据获取接口"""
        cache_key = f"{symbol}_{start}_{end}_{source}"
        
        if cache_key in self._cache:
            return self._cache[cache_key]
        
        data_source = self.sources.get(source)
        if not data_source:
            raise ValueError(f"Unknown source: {source}")
        
        df = data_source.get_daily_data(symbol, start, end)
        self._cache[cache_key] = df
        return df
    
    def get_stock_list(self, source: str = 'akshare') -> list:
        """获取股票列表"""
        data_source = self.sources.get(source)
        if not data_source:
            raise ValueError(f"Unknown source: {source}")
        return data_source.get_stock_list()

# 全局实例
data_provider = DataProvider()
