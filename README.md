# 股票量化回测平台 (Quant Backtest Platform)

一个基于 Python FastAPI + 前端的全栈股票量化回测平台。

## 项目结构

```
quant-backtest-platform/
├── backend/          # FastAPI 后端
│   ├── app/          # 应用代码
│   │   ├── api/      # API 路由
│   │   ├── core/     # 核心配置
│   │   ├── models/   # 数据模型
│   │   ├── services/ # 业务逻辑
│   │   ├── data/     # 数据处理
│   │   └── tests/    # 测试
│   └── requirements.txt
├── frontend/         # 前端应用
│   └── src/          # 源代码
├── data/             # 数据存储
└── docs/             # 文档
```

## 快速开始

### 后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### 前端

```bash
cd frontend
npm install
npm run dev
```

## 功能特性

- 📈 股票数据获取与存储
- 📊 量化策略回测
- 🎯 实时行情监控
- 📉 可视化图表
- 🔐 用户认证管理

## 技术栈

- **后端**: FastAPI, SQLAlchemy, Pydantic
- **数据**: AkShare, Pandas, NumPy
- **前端**: React/Vue (待定)
- **数据库**: PostgreSQL/SQLite

## License

MIT
