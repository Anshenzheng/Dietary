# AI智能助手聊天应用

一个基于Angular 17的现代化AI聊天应用，支持与后端AI Agent进行实时对话，并能够正确渲染Markdown格式的响应内容。

## ✨ 功能特性

- 🤖 **AI对话**: 与后端AI Agent进行实时对话
- 📝 **Markdown支持**: 完整支持Markdown格式渲染，包括代码高亮、表格、列表等
- 🎨 **现代化UI**: 基于Angular Material的优雅界面设计
- 🌓 **主题切换**: 支持浅色/深色主题切换
- 📱 **响应式设计**: 完美适配桌面和移动设备
- 💾 **本地存储**: 自动保存聊天历史记录
- ⌨️ **键盘快捷键**: Enter发送消息，Shift+Enter换行
- 🔄 **实时状态**: 显示AI输入状态和错误处理

## 🚀 技术栈

- **前端框架**: Angular 17+
- **UI组件库**: Angular Material
- **Markdown渲染**: ngx-markdown
- **样式**: SCSS + CSS Grid/Flexbox
- **状态管理**: Angular内置服务 + RxJS
- **HTTP客户端**: Angular HttpClient

## 📋 系统要求

- Node.js 18.0.0 或更高版本
- npm 9.0.0 或更高版本
- Angular CLI 17.0.0 或更高版本

## 🛠️ 安装和运行

### 1. 克隆项目
```bash
git clone <repository-url>
cd ai-chat-app
```

### 2. 安装依赖
```bash
npm install
```

### 3. 启动开发服务器
```bash
ng serve
```

应用将在 `http://localhost:4200` 启动

### 4. 构建生产版本
```bash
ng build
```

## 🔧 配置说明

### 后端API配置

默认配置的后端服务地址为：
```
http://localhost:8090/spring-ai/ai/agent
```

如需修改，请编辑 `src/app/services/ai-agent.service.ts` 文件中的 `baseUrl` 属性。

### 环境配置

项目支持多环境配置，可以通过环境变量进行配置：

```bash
# 开发环境
ng serve --configuration=development

# 生产环境
ng build --configuration=production
```

## 📱 使用方法

### 基本操作

1. **发送消息**: 在输入框中输入消息，按Enter键或点击发送按钮
2. **换行**: 按Shift+Enter键进行换行
3. **清空输入**: 点击清空按钮清空当前输入内容
4. **清空聊天记录**: 点击头部工具栏的清空按钮
5. **切换主题**: 点击头部工具栏的主题切换按钮

### 键盘快捷键

- `Enter`: 发送消息
- `Shift + Enter`: 换行
- `Ctrl/Cmd + K`: 聚焦输入框

## 🏗️ 项目结构a

```
src/
├── app/
│   ├── components/           # 组件目录
│   │   ├── chat-window/     # 主聊天窗口组件
│   │   ├── message-input/   # 消息输入组件
│   │   └── message-bubble/  # 消息气泡组件
│   ├── services/            # 服务目录
│   │   ├── chat.service.ts      # 聊天服务
│   │   └── ai-agent.service.ts  # AI Agent服务
│   ├── models/              # 数据模型
│   │   └── message.model.ts     # 消息模型
│   ├── interfaces/          # 接口定义
│   │   └── chat.interface.ts    # 聊天接口
│   └── shared/              # 共享资源
│       └── pipes/           # 管道
├── assets/                  # 静态资源
└── styles/                  # 全局样式
```

## 🎨 自定义主题

项目支持自定义主题，可以通过修改 `src/styles.scss` 文件来调整：

### 颜色配置
```scss
$primary-palette: mat.define-palette(mat.$cyan-palette);
$accent-palette: mat.define-palette(mat.$orange-palette, A200, A100, A400);
$warn-palette: mat.define-palette(mat.$red-palette);
```

### 深色主题
项目自动支持深色主题，用户可以通过界面按钮进行切换。

## 📊 性能优化

- **变更检测**: 使用OnPush策略优化组件性能
- **懒加载**: 支持组件懒加载
- **虚拟滚动**: 大量消息时的性能优化
- **内存管理**: 自动清理订阅和资源

## 🧪 测试

### 运行单元测试
```bash
ng test
```

### 运行E2E测试
```bash
ng e2e
```

### 测试覆盖率
```bash
ng test --code-coverage
```

## 🚀 部署

### 构建生产版本
```bash
ng build --configuration=production
```

### Docker部署
```dockerfile
FROM nginx:alpine
COPY dist/ai-chat-app /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 🔒 安全特性

- **XSS防护**: 输入内容自动过滤
- **输入验证**: 消息长度和内容验证
- **错误处理**: 完善的错误处理机制
- **HTTPS支持**: 生产环境HTTPS配置

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🆘 常见问题

### Q: 如何修改后端API地址？
A: 编辑 `src/app/services/ai-agent.service.ts` 文件中的 `baseUrl` 属性。

### Q: 如何自定义主题颜色？
A: 修改 `src/styles.scss` 文件中的调色板配置。

### Q: 如何添加新的Markdown功能？
A: 项目使用ngx-markdown库，可以通过配置扩展Markdown功能。

### Q: 如何优化性能？
A: 使用OnPush变更检测策略，避免不必要的DOM更新。

## 📞 技术支持

如有问题或建议，请通过以下方式联系：

- 提交 Issue
- 发送邮件
- 项目讨论区

---

**享受与AI的智能对话体验！** 🚀
