# LangGraph 演示项目

这是一个简单的LangGraph演示应用，包含前端界面和后端Node.js服务。

## 功能特性

- 简单的前端界面，包含输入框和按钮
- 后端Node.js服务，使用LangGraph创建AI代理
- 支持实时查询和响应

## 安装和运行

1. 安装依赖：
```bash
npm install
```

2. 设置环境变量（需要Anthropic API密钥）：
```bash
export ANTHROPIC_API_KEY="your-api-key-here"
```

3. 启动服务：
```bash
npm start
```

4. 在浏览器中打开 `http://localhost:3000`

## 项目结构

- `server.js` - Node.js后端服务
- `public/` - 前端静态文件
  - `index.html` - 主页面
  - `style.css` - 样式文件
  - `script.js` - 前端JavaScript
