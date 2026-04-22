import akshare as ak
import pandas as pd
from .base import DataSource

class AKShareSource(DataSource):
    def get_daily_data(self, symbol: str, start: str, end: str) -> pd.DataFrame:
        """获取 A 股日线数据"""
        # symbol 格式: 000001.SZ -> sz000001
        code, exchange = symbol.split('.')
        prefix = 'sh' if exchange == 'SH' else 'sz'
        ak_code = f"{prefix}{code}"
        
        df = ak.stock_zh_a_hist(
            symbol=ak_code,
            period="daily",
            start_date=start.replace('-', ''),
            end_date=end.replace('-', ''),
            adjust="qfq"  # 前复权
        )
        
        df.columns = ['date', 'open', 'close', 'high', 'low', 'volume', 'amount', 
                      'amplitude', 'pct_change', 'change_amount', 'turnover']
        df['date'] = pd.to_datetime(df['date'])
        df.set_index('date', inplace=True)
        return df
    
    def get_stock_list(self) -> list:
        """获取 A 股列表"""
        df = ak.stock_zh_a_spot_em()
        return df[['代码', '名称']].to_dict('records')
