#!/bin/bash
# 后端服务启动脚本（带超时检测）

set -e

LOG_FILE="/home/admin/projects/quant-backtest-platform/logs/backend.log"
PID_FILE="/tmp/uvicorn.pid"
TIMEOUT=30

echo "======================================"
echo "启动后端服务"
echo "======================================"

# 检查端口是否被占用
echo "[1/4] 检查端口 8000..."
if ss -tlnp | grep -q ":8000"; then
    echo "⚠️  端口 8000 被占用，尝试释放..."
    # 查找并终止占用端口的进程
    PID=$(ss -tlnp | grep ":8000" | grep -oP 'pid=\K[0-9]+')
    if [ -n "$PID" ]; then
        echo "  终止进程 PID: $PID"
        kill $PID 2>/dev/null || true
        sleep 2
    fi
fi

# 检查并终止旧的 uvicorn 进程
echo "[2/4] 清理旧进程..."
if [ -f "$PID_FILE" ]; then
    OLD_PID=$(cat "$PID_FILE" 2>/dev/null)
    if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
        echo "  终止旧进程 PID: $OLD_PID"
        kill "$OLD_PID" 2>/dev/null || true
        sleep 2
    fi
fi

# 清理日志
echo "[3/4] 清理日志..."
> "$LOG_FILE"

# 启动服务
echo "[4/4] 启动 Uvicorn..."
cd /home/admin/projects/quant-backtest-platform/backend
source venv/bin/activate

# 后台启动并记录 PID
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1 > "$LOG_FILE" 2>&1 &
NEW_PID=$!
echo $NEW_PID > "$PID_FILE"

echo "  进程 PID: $NEW_PID"

# 等待服务启动（带超时）
echo ""
echo "等待服务启动 (超时: ${TIMEOUT}s)..."
START_TIME=$(date +%s)

while true; do
    # 检查进程是否还在运行
    if ! kill -0 $NEW_PID 2>/dev/null; then
        echo "❌ 进程已退出"
        echo ""
        echo "错误日志:"
        tail -30 "$LOG_FILE"
        exit 1
    fi
    
    # 检查健康接口
    if curl -s http://127.0.0.1:8000/health > /dev/null 2>&1; then
        echo "✅ 服务启动成功!"
        echo ""
        echo "服务信息:"
        echo "  地址: http://127.0.0.1:8000"
        echo "  文档: http://127.0.0.1:8000/docs"
        echo "  PID:  $NEW_PID"
        echo "  日志:  tail -f $LOG_FILE"
        exit 0
    fi
    
    # 检查超时
    CURRENT_TIME=$(date +%s)
    ELAPSED=$((CURRENT_TIME - START_TIME))
    
    if [ $ELAPSED -ge $TIMEOUT ]; then
        echo ""
        echo "❌ 启动超时 (${TIMEOUT}s)"
        echo ""
        echo "进程状态:"
        ps aux | grep $NEW_PID | grep -v grep || echo "进程不存在"
        echo ""
        echo "日志内容:"
        tail -50 "$LOG_FILE"
        echo ""
        echo "可能的错误:"
        echo "  1. 代码语法错误"
        echo "  2. 依赖缺失"
        echo "  3. 端口冲突"
        echo "  4. 数据库连接失败"
        
        # 终止进程
        kill $NEW_PID 2>/dev/null || true
        exit 1
    fi
    
    # 显示进度
    echo -n "."
    sleep 1
done
