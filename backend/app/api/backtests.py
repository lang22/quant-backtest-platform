from fastapi import APIRouter, HTTPException
from typing import List
from app.models.strategy import BacktestResult, BacktestSummary
from app import storage

router = APIRouter(prefix="/backtests", tags=["backtests"])


@router.get("/", response_model=List[BacktestSummary])
def list_backtests():
    """列出所有回测"""
    backtests = storage.get_all_backtests()
    
    results = [
        BacktestSummary(
            id=b["id"],
            strategy_id=b["strategy_id"],
            strategy_name=b["strategy_name"],
            name=b["config"].get("name") or f"回测 #{b['id']}",
            start_date=b["config"]["start_date"],
            end_date=b["config"]["end_date"],
            total_return=b["metrics"]["total_return"] if b.get("metrics") else 0,
            sharpe_ratio=b["metrics"]["sharpe_ratio"] if b.get("metrics") else 0,
            max_drawdown=b["metrics"]["max_drawdown"] if b.get("metrics") else 0,
            status=b["status"],
            created_at=b["created_at"]
        )
        for b in backtests
    ]
    
    return results


@router.get("/{backtest_id}", response_model=BacktestResult)
def get_backtest(backtest_id: str):
    """获取回测详情"""
    backtest = storage.get_backtest(backtest_id)
    if backtest is None:
        raise HTTPException(status_code=404, detail="Backtest not found")
    return BacktestResult(**backtest)


@router.delete("/{backtest_id}")
def delete_backtest(backtest_id: str):
    """删除回测"""
    if not storage.delete_backtest(backtest_id):
        raise HTTPException(status_code=404, detail="Backtest not found")
    return {"message": "Backtest deleted"}


@router.get("/{backtest_id}/chart-data")
def get_backtest_chart_data(backtest_id: str):
    """获取回测图表数据"""
    backtest = storage.get_backtest(backtest_id)
    if backtest is None:
        raise HTTPException(status_code=404, detail="Backtest not found")
    
    return {
        "dates": [str(d["date"]) for d in backtest.get("daily_values", [])],
        "portfolio_values": [d["total_value"] for d in backtest.get("daily_values", [])],
        "cash": [d["cash"] for d in backtest.get("daily_values", [])],
        "drawdown": [],
        "trades": [
            {
                "date": str(t["date"]),
                "symbol": t["symbol"],
                "action": t["action"],
                "price": t["price"],
                "shares": t["shares"]
            }
            for t in backtest.get("trades", [])
        ]
    }
