# SSH 隧道开发指南

## 安全开发模式

为了保护项目在未完成安全机制前不暴露在互联网，我们使用 **本地监听 + SSH 隧道** 的方式访问。

---

## 服务器端（当前机器）

服务仅监听 `127.0.0.1`（本地回环），不对外暴露：

```bash
# 启动服务（仅本地可访问）
~/projects/quant-backtest-platform/start.sh

# 查看监听状态（应该只有 127.0.0.1）
ss -tlnp | grep -E "8000|8080"
```

---

## 本地开发机 - Windows 系统

### 方法一：使用 PowerShell（推荐）

#### 1. 建立 SSH 隧道

```powershell
# 打开 PowerShell，运行：
ssh -L 8000:localhost:8000 -L 8080:localhost:8080 -N your-server-ip

# 后台运行（使用 Start-Process）
Start-Process ssh -ArgumentList "-L 8000:localhost:8000 -L 8080:localhost:8080 -N your-server-ip" -WindowStyle Hidden
```

#### 2. 本地访问

隧道建立后，在浏览器访问：

- 前端: http://localhost:8080
- 后端 API: http://localhost:8000
- API 文档: http://localhost:8000/docs

#### 3. 关闭隧道

```powershell
# 查找 SSH 进程
Get-Process | Where-Object {$_.ProcessName -like "*ssh*"}

# 关闭所有 SSH 进程
Get-Process | Where-Object {$_.ProcessName -like "*ssh*"} | Stop-Process

# 或者使用任务管理器结束 ssh.exe
```

---

### 方法二：使用 PuTTY（图形界面）

#### 1. 配置隧道

1. 打开 PuTTY
2. 在 **Session** 页面输入服务器 IP 和端口（22）
3. 展开 **Connection** → **SSH** → **Tunnels**
4. 添加两个隧道：
   - Source port: `8000`, Destination: `localhost:8000`, 点击 **Add**
   - Source port: `8080`, Destination: `localhost:8080`, 点击 **Add**
5. 返回 **Session** 页面，保存配置（Saved Sessions）
6. 点击 **Open** 连接

#### 2. 本地访问

连接成功后，浏览器访问：

- 前端: http://localhost:8080
- API 文档: http://localhost:8000/docs

---

### 方法三：使用 Windows Terminal + 配置文件

#### 1. 在 Windows Terminal 中添加配置

打开 `settings.json`（Ctrl+, → 打开 JSON），在 `profiles` → `list` 中添加：

```json
{
    "name": "Quant Dev Tunnel",
    "commandline": "ssh -L 8000:localhost:8000 -L 8080:localhost:8080 your-username@your-server-ip",
    "icon": "none"
}
```

#### 2. 一键连接

在 Windows Terminal 下拉菜单中选择 "Quant Dev Tunnel" 即可。

---

### 方法四：使用 SSH 配置文件

#### 1. 创建/编辑 SSH 配置文件

文件路径：`C:\Users\你的用户名\.ssh\config`

```
Host quant-dev
    HostName your-server-ip
    User your-username
    LocalForward 8000 localhost:8000
    LocalForward 8080 localhost:8080
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

#### 2. 快速连接

```powershell
# PowerShell 或 CMD 中运行
ssh quant-dev
```

---

## 本地开发机 - macOS / Linux

### 1. 建立 SSH 隧道

```bash
# 将远程的 8000 和 8080 端口映射到本地
ssh -L 8000:localhost:8000 -L 8080:localhost:8080 -N your-server-ip

# 或者使用后台模式
ssh -f -N -L 8000:localhost:8000 -L 8080:localhost:8080 your-server-ip
```

### 2. 本地访问

- 前端: http://localhost:8080
- 后端 API: http://localhost:8000
- API 文档: http://localhost:8000/docs

### 3. 关闭隧道

```bash
# 查找并关闭 SSH 隧道进程
ps aux | grep "ssh -L"
pkill -f "ssh -L.*8000.*8080"
```

### 4. SSH 别名配置

在 `~/.ssh/config` 添加：

```
Host quant-dev
    HostName your-server-ip
    User your-username
    LocalForward 8000 localhost:8000
    LocalForward 8080 localhost:8080
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

然后运行：`ssh quant-dev`

---

## 验证连接

### Windows PowerShell

```powershell
# 测试后端健康检查
curl http://localhost:8000/health
# 应该返回: {"status":"ok","version":"0.1.0"}

# 或 Invoke-RestMethod
Invoke-RestMethod -Uri http://localhost:8000/health
```

### CMD

```cmd
curl http://localhost:8000/health
```

### 浏览器

直接访问：http://localhost:8080

---

## 常见问题

### Q: Windows 没有 ssh 命令？

**A:** Windows 10/11 已内置 OpenSSH，如没有：
- 设置 → 应用 → 可选功能 → 添加功能 → OpenSSH 客户端
- 或使用 Git Bash（安装 Git 时自带）

### Q: 端口被占用？

**A:** 
```powershell
# Windows 查看占用
netstat -ano | findstr :8000
netstat -ano | findstr :8080

# 更换本地端口
ssh -L 18000:localhost:8000 -L 18080:localhost:8080 your-server-ip
# 然后访问 http://localhost:18080
```

### Q: 连接断开？

**A:** 在 SSH 配置中添加：
```
ServerAliveInterval 60
ServerAliveCountMax 3
```

---

## 安全提示

- ✅ 开发阶段使用 SSH 隧道
- ✅ 服务仅监听 127.0.0.1
- ⚠️ 完成用户认证、HTTPS 后再开放公网访问
- ⚠️ 生产环境需配置防火墙、Nginx、SSL 证书

---

## 快速检查清单

```bash
# 服务器端检查（SSH 到服务器后运行）
ss -tlnp | grep -E "8000|8080"  # 应该显示 127.0.0.1:8000 和 127.0.0.1:8080

# Windows 本地检查（PowerShell）
curl http://localhost:8000/health
Invoke-RestMethod -Uri http://localhost:8000/health
```
