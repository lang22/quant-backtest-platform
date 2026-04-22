# SSH 连接问题解决指南

## 问题: Permission denied (publickey,gssapi-keyex,gssapi-with-mic)

这个错误表示服务器要求密钥认证，但你的 Windows 机器没有提供有效的密钥。

---

## 解决方案一：生成 SSH 密钥对（推荐）

### 1. Windows 生成密钥

在 **PowerShell** 或 **Git Bash** 中运行：

```powershell
# 生成密钥对（使用 ed25519 算法，更安全）
ssh-keygen -t ed25519 -C "your-email@example.com"

# 或传统 RSA
ssh-keygen -t rsa -b 4096 -C "your-email@example.com"
```

按提示操作：
- 保存位置：直接回车（默认 `C:\Users\你的用户名\.ssh\id_ed25519`）
- 密码：可设为空（方便）或设置密码（更安全）

### 2. 复制公钥到服务器

**方法 A：使用 ssh-copy-id（需要安装 Git Bash 或 OpenSSH）**

```powershell
# 将公钥复制到服务器
ssh-copy-id -i ~/.ssh/id_ed25519.pub your-username@your-server-ip

# 如果 ssh-copy-id 不可用，手动复制
```

**方法 B：手动复制（Windows）**

```powershell
# 显示公钥内容
cat ~/.ssh/id_ed25519.pub
# 或
type C:\Users\你的用户名\.ssh\id_ed25519.pub
```

复制输出的内容，然后 SSH 登录服务器，执行：

```bash
# 在服务器上执行
echo "粘贴你的公钥内容" >> ~/.ssh/authorized_keys
```

### 3. 测试连接

```powershell
ssh your-username@your-server-ip
```

---

## 解决方案二：使用密码认证（临时）

如果你暂时不想配置密钥，可以让服务器允许密码登录：

### 服务器端（已执行）

```bash
# 编辑 SSH 配置
sudo nano /etc/ssh/sshd_config

# 修改或添加以下行：
PasswordAuthentication yes
PermitRootLogin no  # 安全建议

# 重启 SSH 服务
sudo systemctl restart sshd
# 或
sudo service ssh restart
```

### Windows 连接

```powershell
ssh your-username@your-server-ip
# 输入密码
```

⚠️ **安全提醒**：密码认证不如密钥安全，建议仅临时使用。

---

## 解决方案三：使用现有密钥

如果你已有 SSH 密钥，指定使用：

```powershell
# 使用特定密钥连接
ssh -i C:\Users\你的用户名\.ssh\id_ed25519 your-username@your-server-ip

# 带隧道的完整命令
ssh -i C:\Users\你的用户名\.ssh\id_ed25519 \
    -L 8000:localhost:8000 \
    -L 8080:localhost:8080 \
    your-username@your-server-ip
```

---

## 解决方案四：使用 VS Code Remote-SSH（推荐开发者）

### 1. 安装 VS Code 插件

- Remote - SSH
- Remote - SSH: Editing

### 2. 配置 SSH

按 `Ctrl+Shift+P` → `Remote-SSH: Open SSH Configuration File`

添加：

```
Host quant-dev
    HostName your-server-ip
    User your-username
    IdentityFile ~/.ssh/id_ed25519
    LocalForward 8000 localhost:8000
    LocalForward 8080 localhost:8080
```

### 3. 连接

按 `Ctrl+Shift+P` → `Remote-SSH: Connect to Host` → 选择 `quant-dev`

VS Code 会自动建立连接并转发端口。

---

## 快速检查清单

### Windows 检查

```powershell
# 1. 检查是否有密钥
ls ~/.ssh/

# 2. 检查密钥权限（应该只有你自己有权限）
# Windows: 右键 → 属性 → 安全

# 3. 测试 SSH 连接
ssh -v your-username@your-server-ip
# -v 显示详细日志，帮助排查
```

### 服务器检查

```bash
# 1. 检查 authorized_keys 权限
ls -la ~/.ssh/
# 应该是: -rw------- (600)

# 2. 检查公钥是否正确添加
tail ~/.ssh/authorized_keys

# 3. 检查 SSH 日志
sudo tail -f /var/log/auth.log
# 或
sudo journalctl -u sshd -f
```

---

## 常见问题

### Q: 提示 "Bad permissions"？

**A:** Windows 上需要正确设置密钥文件权限：

```powershell
# PowerShell 修复权限
icacls C:\Users\你的用户名\.ssh\id_ed25519 /inheritance:r
icacls C:\Users\你的用户名\.ssh\id_ed25519 /grant:r "$($env:USERNAME):(R)"
```

### Q: 还是 Permission denied？

**A:** 检查服务器端：

```bash
# 查看 SSH 日志
cat /var/log/auth.log | grep "Failed"

# 检查 SELinux（如果有）
getenforce
# 临时关闭
sudo setenforce 0
```

### Q: 使用密码但提示 "Permission denied"？

**A:** 服务器可能禁用了密码认证，需要启用：

```bash
# 服务器端
sudo nano /etc/ssh/sshd_config
# 设置: PasswordAuthentication yes
sudo systemctl restart sshd
```

---

## 推荐配置（安全 + 便利）

### Windows 配置 `C:\Users\用户名\.ssh\config`：

```
Host quant-dev
    HostName your-server-ip
    User your-username
    IdentityFile ~/.ssh/id_ed25519
    LocalForward 8000 localhost:8000
    LocalForward 8080 localhost:8080
    ServerAliveInterval 60
    ServerAliveCountMax 3
    # 如果需要用密码（不推荐长期使用）
    # PreferredAuthentications password
```

### 连接命令：

```powershell
# 简单连接
ssh quant-dev

# 开发时保持连接（自动转发端口）
ssh -N quant-dev
```

---

## 服务器信息

- **IP**: 47.112.184.34
- **用户**: admin
- **当前认证方式**: 密钥认证（已配置 2 个公钥）

如果你需要将本地公钥添加到服务器，请把公钥内容发给我，或手动添加到服务器的 `~/.ssh/authorized_keys`。
