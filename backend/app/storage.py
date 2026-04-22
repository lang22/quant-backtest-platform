"""
Simple SQLite-based storage for strategies and backtests.
Provides persistence across server restarts.
"""
import sqlite3
import json
from datetime import datetime, date
from pathlib import Path
from typing import Optional, List, Any
from decimal import Decimal

def json_serializer(obj):
    """Handle non-standard JSON types."""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, Decimal):
        return float(obj)
    if hasattr(obj, '__dict__'):
        return obj.__dict__
    raise TypeError(f"Object of type {type(obj).__name__} is not JSON serializable")

DB_PATH = str(Path(__file__).parent.parent / "data" / "quant.db")

def get_db():
    """Get database connection, creating if needed."""
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize database tables."""
    conn = get_db()
    cursor = conn.cursor()
    
    # Strategies table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS strategies (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            category TEXT DEFAULT 'custom',
            tags TEXT DEFAULT '[]',
            indicators TEXT DEFAULT '[]',
            signals TEXT DEFAULT '[]',
            risk_management TEXT DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            backtest_count INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1
        )
    """)
    
    # Backtests table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS backtests (
            id TEXT PRIMARY KEY,
            strategy_id TEXT NOT NULL,
            strategy_name TEXT NOT NULL,
            config TEXT NOT NULL,
            trades TEXT DEFAULT '[]',
            daily_values TEXT DEFAULT '[]',
            metrics TEXT,
            status TEXT DEFAULT 'running',
            error_message TEXT,
            created_at TEXT NOT NULL,
            completed_at TEXT,
            duration_seconds REAL,
            FOREIGN KEY (strategy_id) REFERENCES strategies(id)
        )
    """)
    
    conn.commit()
    conn.close()

def row_to_strategy(row) -> dict:
    """Convert database row to strategy dict."""
    if row is None:
        return None
    return {
        "id": row["id"],
        "name": row["name"],
        "description": row["description"],
        "category": row["category"],
        "tags": json.loads(row["tags"]),
        "indicators": json.loads(row["indicators"]),
        "signals": json.loads(row["signals"]),
        "risk_management": json.loads(row["risk_management"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "backtest_count": row["backtest_count"],
        "is_active": bool(row["is_active"])
    }

def row_to_backtest(row) -> dict:
    """Convert database row to backtest dict."""
    if row is None:
        return None
    return {
        "id": row["id"],
        "strategy_id": row["strategy_id"],
        "strategy_name": row["strategy_name"],
        "config": json.loads(row["config"]),
        "trades": json.loads(row["trades"]),
        "daily_values": json.loads(row["daily_values"]),
        "metrics": json.loads(row["metrics"]) if row["metrics"] else None,
        "status": row["status"],
        "error_message": row["error_message"],
        "created_at": row["created_at"],
        "completed_at": row["completed_at"],
        "duration_seconds": row["duration_seconds"]
    }

# Strategy operations
def save_strategy(strategy_data: dict) -> dict:
    """Save a strategy to database."""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT OR REPLACE INTO strategies 
        (id, name, description, category, tags, indicators, signals, 
         risk_management, created_at, updated_at, backtest_count, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        strategy_data["id"],
        strategy_data["name"],
        strategy_data.get("description"),
        strategy_data.get("category", "custom"),
        json.dumps(strategy_data.get("tags", []), default=json_serializer),
        json.dumps(strategy_data.get("indicators", []), default=json_serializer),
        json.dumps(strategy_data.get("signals", []), default=json_serializer),
        json.dumps(strategy_data.get("risk_management", {}), default=json_serializer),
        strategy_data["created_at"],
        strategy_data["updated_at"],
        strategy_data.get("backtest_count", 0),
        int(strategy_data.get("is_active", True))
    ))
    
    conn.commit()
    conn.close()
    return strategy_data

def get_strategy(strategy_id: str) -> Optional[dict]:
    """Get a strategy by ID."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM strategies WHERE id = ?", (strategy_id,))
    row = cursor.fetchone()
    conn.close()
    return row_to_strategy(row)

def get_all_strategies(category: Optional[str] = None, active_only: bool = True) -> List[dict]:
    """Get all strategies, optionally filtered."""
    conn = get_db()
    cursor = conn.cursor()
    
    query = "SELECT * FROM strategies WHERE 1=1"
    params = []
    
    if active_only:
        query += " AND is_active = 1"
    if category:
        query += " AND category = ?"
        params.append(category)
    
    query += " ORDER BY created_at DESC"
    
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    
    return [row_to_strategy(row) for row in rows]

def delete_strategy(strategy_id: str) -> bool:
    """Soft delete a strategy."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE strategies SET is_active = 0 WHERE id = ?", (strategy_id,))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

# Backtest operations
def save_backtest(backtest_data: dict) -> dict:
    """Save a backtest to database."""
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT OR REPLACE INTO backtests 
        (id, strategy_id, strategy_name, config, trades, daily_values, 
         metrics, status, error_message, created_at, completed_at, duration_seconds)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        backtest_data["id"],
        backtest_data["strategy_id"],
        backtest_data["strategy_name"],
        json.dumps(backtest_data["config"], default=json_serializer),
        json.dumps(backtest_data.get("trades", []), default=json_serializer),
        json.dumps(backtest_data.get("daily_values", []), default=json_serializer),
        json.dumps(backtest_data.get("metrics"), default=json_serializer) if backtest_data.get("metrics") else None,
        backtest_data.get("status", "running"),
        backtest_data.get("error_message"),
        backtest_data["created_at"],
        backtest_data.get("completed_at"),
        backtest_data.get("duration_seconds")
    ))
    
    conn.commit()
    conn.close()
    return backtest_data

def get_backtest(backtest_id: str) -> Optional[dict]:
    """Get a backtest by ID."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM backtests WHERE id = ?", (backtest_id,))
    row = cursor.fetchone()
    conn.close()
    return row_to_backtest(row)

def get_strategy_backtests(strategy_id: str) -> List[dict]:
    """Get all backtests for a strategy."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT * FROM backtests WHERE strategy_id = ? ORDER BY created_at DESC",
        (strategy_id,)
    )
    rows = cursor.fetchall()
    conn.close()
    return [row_to_backtest(row) for row in rows]

def get_all_backtests() -> List[dict]:
    """Get all backtests."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM backtests ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [row_to_backtest(row) for row in rows]

def delete_backtest(backtest_id: str) -> bool:
    """Delete a backtest."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM backtests WHERE id = ?", (backtest_id,))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

# Initialize on import
init_db()
