# 开发管理文档

本文档用于管理 Quant Backtest Platform 的开发过程，记录技术决策、问题和解决方案。

## 开发日志

### 2026-04-23 (续)

#### 已完成

1. **后端 eval 注入漏洞修复**
   - 用 `numexpr.evaluate()` 替换 `eval()`
   - 限制只允许数学运算和比较运算符
   - 防止代码注入攻击

2. **RSI 除零保护**
   - `backtest.py` 第 138-140 行
   - 当 loss 为 0 时，RSI 设为 100（而非除零错误）

3. **日期序列化 bug 修复**
   - `storage.py` 添加 `json_serializer` 函数
   - 处理 `date`、`Decimal`、`UUID` 类型
   - 修复回测结果无法持久化的 500 错误

4. **Ant Design 迁移（进行中）**
   - 前端已安装 antd、@ant-design/icons、@ant-design/charts、@ant-design/plots
   - StrategyList、StrategyEditor、BacktestRunner、BacktestHistory 已迁移到 antd
   - 迁移后 bundle 增大，esbuild build 在当前服务器环境 OOM

5. **前端组件 antd 迁移详情**
   - StrategyPage: 迁移到 antd Tabs
   - StrategyList: antd Table + edit 按钮
   - StrategyEditor: antd Steps + Form，支持 editingStrategy prop 编辑模式
   - BacktestRunner: antd Steps + DatePicker
   - BacktestHistory: antd Table + Modal 详情

6. **回测引擎验证**
   - 简单动量策略回测成功（pct_change 信号的买入/卖出）
   - 结果: -7.06% 收益率，52 次交易，26 盈/26 亏
   - 双均线策略因 mock 数据均值回归特性 + NaN 比较问题暂未触发交易

7. **CORS 配置更新**
   - 后端允许 `http://127.0.0.1:8080` 和 `http://localhost:8080`

#### 待办

- [ ] 完成 Ant Design 完整迁移（前端需在内存充足环境 build）
- [ ] 添加数据库持久化（当前为内存存储）
- [ ] 实现真实数据源（akshare 集成）
- [ ] 添加用户认证
- [ ] 回测结果导出功能
- [ ] 策略模板市场
- [ ] 回测图表可视化（ECharts）

---

## 技术决策记录

### ADR-001: 数据模型分离

**日期**: 2026-04-23
**状态**: 已采纳

**背景**: 策略和回测配置最初概念混淆，前端展示重复。

**决策**:
- `Strategy`: 可复用的策略模板（技术指标、信号规则、风控）
- `BacktestConfig`: 单次回测的执行参数（股票池、时间范围、资金）

**影响**:
- 策略可多次回测
- 回测历史关联策略
- 支持参数覆盖

---

### ADR-002: Vite 代理模式

**日期**: 2026-04-23
**状态**: 已采纳

**背景**: 前后端分离开发，需要解决 CORS 问题。

**决策**:
```javascript
// vite.config.js
proxy: {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true
  }
}
```

**影响**:
- 前端代码使用相对路径 `/api/v1/xxx`
- 开发时代理到后端
- 生产环境由 Nginx 处理

---

### ADR-003: 错误处理策略

**日期**: 2026-04-23
**状态**: 已采纳

**背景**: 前端需要统一处理 API 错误，避免 `[object Object]`。

**决策**:
1. Axios 拦截器统一处理 HTTP 错误
2. 按错误类型分类
3. 创建自定义 Error 对象，保留原始错误
4. 页面组件显示 Alert 提示

---

### ADR-004: 安全表达式评估

**日期**: 2026-04-23
**状态**: 已采纳

**背景**: 回测引擎使用 `eval()` 执行用户定义的信号条件，存在代码注入风险。

**决策**:
- 用 `numexpr.evaluate()` 替换 `eval()`
- 正则验证变量名必须以字母开头
- 变量必须在 local_dict 中存在
- numexpr 自动清理输入，防止注入

---

### ADR-005: UI 框架迁移 MUI → Ant Design

**日期**: 2026-04-23
**状态**: 部分完成

**背景**: 用户要求统一 UI 风格。

**决策**:
- 迁移到 Ant Design 组件库
- 使用 antd Tabs、Table、Form、Steps、DatePicker、Modal
- 注意 antd 包体积较大（antd 60MB + charts 12MB + plots 12MB），需在构建时注意资源

---

## 问题追踪

### Issue-001: 前端提交回测失败

**状态**: 已解决 ✅

**现象**: 点击"运行回测"无响应，控制台报错 `[object Object]`

**原因**:
1. 后端 API 路径缺少 `/api/v1` 前缀
2. `BacktestConfig` 模型要求 `strategy_id` 字段

**解决**:
1. 后端添加路由前缀
2. 创建 `BacktestRequest` 模型（不含 strategy_id）
3. 后端从 URL 路径获取 strategy_id

---

### Issue-002: 错误信息显示 `[object Object]`

**状态**: 已解决 ✅

**现象**: 接口报错时前端显示 `[object Object]`

**原因**:
- Axios 错误对象直接传递给 React 渲染
- React 将对象转换为字符串显示 `[object Object]`

**解决**:
1. api.js 拦截器统一处理错误，提取可读消息
2. 创建自定义 Error 对象
3. 页面组件显示 `error.message`

---

### Issue-003: 后端启动超时

**状态**: 已解决 ✅

**现象**: 每次重启后端卡住很久

**解决**: 创建 `start_server.sh` 脚本，30 秒超时检测

---

### Issue-004: 回测结果 500 错误（date 序列化）

**状态**: 已解决 ✅

**现象**: 回测完成后存储时报 500 错误

**原因**: `date` 对象无法直接 JSON 序列化（`datetime.strptime()` 返回 date 类型）

**解决**: `storage.py` 添加 `json_serializer` 函数，处理 date/Decimal/UUID

---

### Issue-005: 前端 esbuild OOM

**状态**: 已知问题 ⚠️

**现象**: Ant Design 迁移后，`npm run build` 被 OOM Kill，`esbuild` 崩溃

**原因**: antd + charts + plots 总计 ~84MB，esbuild 解析时内存不足（服务器总内存 1870MB，Hermes 进程占用 ~800MB）

**解决**: 前端 build 需在内存充足环境进行，当前服务器仅能启动 dev server（无 esbuild 热转译）

---

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/health` | 健康检查 |
| GET | `/api/v1/strategies/` | 策略列表 |
| POST | `/api/v1/strategies/` | 创建策略 |
| GET | `/api/v1/strategies/{id}` | 获取策略 |
| PUT | `/api/v1/strategies/{id}` | 更新策略 |
| DELETE | `/api/v1/strategies/{id}` | 删除策略 |
| POST | `/api/v1/strategies/{id}/backtest` | 运行回测 |
| GET | `/api/v1/backtests/` | 回测历史 |
| GET | `/api/v1/backtests/{id}` | 回测详情 |
| GET | `/api/v1/backtests/{id}/chart-data` | 图表数据 |

---

## 代码审查清单

### 后端

- [x] API 路径统一使用 `/api/v1` 前缀
- [x] Pydantic 模型验证输入参数
- [x] 异常处理返回标准错误格式
- [x] 使用 numexpr 替代 eval()
- [x] RSI 除零保护
- [x] JSON 序列化处理 date/Decimal/UUID

### 前端

- [ ] API 调用使用 `api.js` 封装
- [x] 错误处理显示用户友好消息
- [ ] 加载状态显示 Loading 指示器
- [ ] 表单验证在提交前检查
- [ ] Ant Design 完整迁移

---

## 部署检查清单

### 开发环境

- [x] 后端运行 `127.0.0.1:8000`
- [x] 前端可启动 `127.0.0.1:8080`（dev server）
- [x] Vite 代理配置正确
- [ ] 热更新正常工作（内存限制）

### 生产环境

- [ ] 后端绑定 `0.0.0.0` 或指定内网 IP
- [ ] Nginx 反向代理配置
- [ ] HTTPS 证书配置
- [ ] 数据库持久化
- [ ] 日志轮转配置

---

## 性能优化记录

### 已完成

- 使用 SQLite 持久化存储（内存存储升级）
- Vite 快速 HMR
- FastAPI 异步处理
- numexpr 替代 eval（更安全且更快）

### 计划中

- [ ] Redis 缓存热点数据
- [ ] 回测结果异步计算（Celery）
- [ ] 数据库索引优化
- [ ] 前端组件懒加载
- [ ] antd 按需加载减少 bundle 大小

---

## 服务器资源

- 总内存: 1870 MB
- 当前可用: ~684 MB
- 主要占用: Hermes Agent (~800 MB)
- 构建 antd 前端需要更多内存，建议在本地环境进行 build

---

## 参考文档

- [FastAPI 文档](https://fastapi.tiangolo.com/)
- [React 文档](https://react.dev/)
- [Ant Design 文档](https://ant.design/)
- [Vite 文档](https://vitejs.dev/)
- [numexpr 文档](https://numexpr.readthedocs.io/)

---

*最后更新: 2026-04-23 02:50*
