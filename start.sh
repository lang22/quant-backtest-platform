#!/bin/bash
# 股票量化回测平台启动脚本 (本地开发模式)

echo "======================================"
echo "启动 Quant Backtest Platform"
echo "======================================"
echo "⚠️  本地开发模式 - 仅监听 127.0.0.1"
echo "   如需外网访问，请使用 SSH 隧道:"
echo "   ssh -L 8000:localhost:8000 -L 8080:localhost:8080 user@server"
echo "======================================"
echo ""

# 检查是否已有服务在运行
if ss -tlnp | grep -q ":8000"; then
    echo "⚠️  端口 8000 已被占用，请先停止现有服务"
    exit 1
fi

if ss -tlnp | grep -q ":8080"; then
    echo "⚠️  端口 8080 已被占用，请先停止现有服务"
    exit 1
fi

# 启动后端 (仅本地)
echo "[1/2] 启动后端服务..."
cd /home/admin/projects/quant-backtest-platform/backend
source venv/bin/activate
nohup uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1 > ../logs/backend.log 2>&1 &
echo "  ✅ 后端已启动: http://127.0.0.1:8000"
echo "     API文档: http://127.0.0.1:8000/docs"

# 等待后端启动
sleep 3

# 启动前端 (仅本地)
echo "[2/2] 启动前端服务..."
cd /home/admin/projects/quant-backtest-platform/frontend/dist
nohup python3 -m http.server 8080 --bind 127.0.0.1 > ../../../logs/frontend.log 2>&1 &
echo "  ✅ 前端已启动: http://127.0.0.1:8080"

echo ""
echo "======================================"
echo "服务启动完成！"
echo "======================================"
echo ""
echo "本地访问地址:"
echo "  前端: http://127.0.0.1:8080"
echo "  后端: http://127.0.0.1:8000"
echo "  API:  http://127.0.0.1:8000/docs"
echo ""
echo "SSH 隧道命令 (在本地运行):"
echo "  ssh -L 8000:localhost:8000 -L 8080:localhost:8080 your-server"
echo ""
echo "查看日志:"
echo "  tail -f ~/projects/quant-backtest-platform/logs/backend.log"
echo "  tail -f ~/projects/quant-backtest-platform/logs/frontend.log"
echo ""
echo "停止服务:"
echo "  pkill -f 'uvicorn app.main'"
echo "  pkill -f 'http.server 8080'"
