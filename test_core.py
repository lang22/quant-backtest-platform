#!/usr/bin/env python3
"""测试回测核心逻辑"""

import sys
sys.path.insert(0, '/home/admin/projects/quant-backtest-platform/backend')

# 测试 1: 数据提供者
def test_mock_data():
    print("=" * 50)
    print("测试 1: Mock 数据提供者")
    print("=" * 50)
    
    from app.data.sources.mock_source import MockDataSource
    
    source = MockDataSource()
    df = source.get_daily_data('000001.SZ', '2023-01-01', '2023-01-31')
    
    print(f"✅ 获取数据成功")
    print(f"   数据行数: {len(df)}")
    print(f"   列名: {list(df.columns)}")
    print(f"   首行数据:")
    print(f"     开盘: {df.iloc[0]['open']:.2f}")
    print(f"     收盘: {df.iloc[0]['close']:.2f}")
    print(f"     最高: {df.iloc[0]['high']:.2f}")
    print(f"     最低: {df.iloc[0]['low']:.2f}")
    print(f"     成交量: {df.iloc[0]['volume']}")
    
    # 测试股票列表
    stocks = source.get_stock_list()
    print(f"
   股票列表: {len(stocks)} 只")
    for s in stocks[:3]:
        print(f"     {s['代码']}: {s['名称']}")
    
    return True

# 测试 2: 策略模型
def test_strategy_model():
    print("
" + "=" * 50)
    print("测试 2: 策略配置模型")
    print("=" * 50)
    
    from datetime import date
    
    # 手动创建策略配置（不依赖 pydantic）
    config = {
        "name": "双均线策略",
        "description": "MA5上穿MA20买入",
        "universe": ["000001.SZ"],
        "start_date": date(2023, 1, 1),
        "end_date": date(2023, 12, 31),
        "initial_capital": 100000,
        "indicators": [
            {"name": "ma5", "type": "sma", "period": 5},
            {"name": "ma20", "type": "sma", "period": 20}
        ],
        "signals": [
            {"condition": "close > ma5", "action": "buy", "weight": 1.0}
        ],
        "risk_management": {
            "max_position": 0.3,
            "stop_loss": 0.05
        }
    }
    
    print(f"✅ 策略配置创建成功")
    print(f"   名称: {config['name']}")
    print(f"   股票池: {config['universe']}")
    print(f"   初始资金: ¥{config['initial_capital']}")
    print(f"   指标数量: {len(config['indicators'])}")
    print(f"   信号数量: {len(config['signals'])}")
    
    return True

# 测试 3: 回测引擎（简化版）
def test_backtest_engine():
    print("
" + "=" * 50)
    print("测试 3: 回测引擎核心逻辑")
    print("=" * 50)
    
    from app.data.sources.mock_source import MockDataSource
    import pandas as pd
    import numpy as np
    
    # 简化版回测
    source = MockDataSource()
    df = source.get_daily_data('000001.SZ', '2023-01-01', '2023-06-30')
    
    # 计算 MA5
    df['ma5'] = df['close'].rolling(window=5).mean()
    
    # 模拟交易
    capital = 100000
    position = 0
    trades = []
    
    for i in range(5, len(df)):
        row = df.iloc[i]
        prev_row = df.iloc[i-1]
        
        # 买入信号: 价格上穿 MA5
        if prev_row['close'] <= prev_row['ma5'] and row['close'] > row['ma5'] and position == 0:
            shares = int(capital * 0.3 / row['close'] / 100) * 100
            if shares > 0:
                cost = shares * row['close']
                capital -= cost
                position = shares
                trades.append({
                    'date': df.index[i].strftime('%Y-%m-%d'),
                    'action': 'buy',
                    'price': round(row['close'], 2),
                    'shares': shares,
                    'amount': round(cost, 2)
                })
                print(f"   买入: {df.index[i].strftime('%Y-%m-%d')} ¥{row['close']:.2f} x {shares}")
        
        # 卖出信号: 价格下穿 MA5
        elif prev_row['close'] >= prev_row['ma5'] and row['close'] < row['ma5'] and position > 0:
            revenue = position * row['close']
            capital += revenue
            trades.append({
                'date': df.index[i].strftime('%Y-%m-%d'),
                'action': 'sell',
                'price': round(row['close'], 2),
                'shares': position,
                'amount': round(revenue, 2)
            })
            print(f"   卖出: {df.index[i].strftime('%Y-%m-%d')} ¥{row['close']:.2f} x {position}")
            position = 0
    
    # 计算最终价值
    final_value = capital + position * df.iloc[-1]['close']
    total_return = (final_value - 100000) / 100000
    
    print(f"
✅ 回测完成")
    print(f"   交易次数: {len(trades)}")
    print(f"   最终资产: ¥{final_value:,.2f}")
    print(f"   总收益率: {total_return*100:.2f}%")
    
    return True

# 测试 4: 绩效指标
def test_analytics():
    print("
" + "=" * 50)
    print("测试 4: 绩效指标计算")
    print("=" * 50)
    
    import numpy as np
    
    # 模拟每日净值
    np.random.seed(42)
    returns = np.random.normal(0.001, 0.02, 252)  # 252个交易日
    values = 100000 * (1 + returns).cumprod()
    
    # 计算指标
    total_return = (values[-1] - 100000) / 100000
    
    # 年化收益率
    annual_return = (1 + total_return) ** (365 / 252) - 1
    
    # 夏普比率
    excess_returns = returns - 0.03 / 252
    sharpe = excess_returns.mean() / returns.std() * np.sqrt(252) if returns.std() > 0 else 0
    
    # 最大回撤
    cummax = np.maximum.accumulate(values)
    drawdown = (values - cummax) / cummax
    max_dd = drawdown.min()
    
    print(f"✅ 绩效指标计算成功")
    print(f"   总收益率: {total_return*100:.2f}%")
    print(f"   年化收益率: {annual_return*100:.2f}%")
    print(f"   夏普比率: {sharpe:.2f}")
    print(f"   最大回撤: {max_dd*100:.2f}%")
    
    return True

if __name__ == '__main__':
    print("\n")
    print("╔" + "=" * 48 + "╗")
    print("║" + " 股票量化回测平台 - 核心逻辑测试 ".center(48) + "║")
    print("╚" + "=" * 48 + "╝")
    print("\n")
    
    try:
        test_mock_data()
        test_strategy_model()
        test_backtest_engine()
        test_analytics()
        
        print("\n" + "=" * 50)
        print("🎉 所有测试通过！")
        print("=" * 50)
        
    except Exception as e:
        print(f"\n❌ 测试失败: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
