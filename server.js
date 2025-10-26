import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { tool } from '@langchain/core/tools';
import { ChatOpenAI } from '@langchain/openai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 检查环境变量
// if (!process.env.ANTHROPIC_API_KEY) {
//   console.error('错误: 请设置 ANTHROPIC_API_KEY 环境变量');
//   process.exit(1);
// }

// 创建一个简单的搜索工具
const searchTool = tool(
  async ({ query }) => {
    console.log('🔍 工具调用 - searchTool');
    console.log('📝 工具输入参数:', { query });
    
    // 模拟搜索功能
    const responses = {
      '天气': '今天天气晴朗，温度适宜。',
      '时间': `当前时间是 ${new Date().toLocaleString('zh-CN')}`,
      '你好': '你好！我是LangGraph AI助手，很高兴为您服务！',
      '帮助': '我可以回答各种问题，包括天气、时间、一般知识等。请告诉我您想了解什么。'
    };
    
    // 简单的关键词匹配
    for (const [keyword, response] of Object.entries(responses)) {
      if (query.includes(keyword)) {
        console.log('✅ 工具匹配到关键词:', keyword);
        console.log('📤 工具返回结果:', response);
        return response;
      }
    }
    
    const defaultResponse = `我收到了您的查询："${query}"。这是一个模拟的搜索工具响应。在实际应用中，这里会连接到真实的搜索API。`;
    console.log('📤 工具返回默认结果:', defaultResponse);
    return defaultResponse;
  },
  {
    name: "search",
    description: "搜索工具，用于回答用户的各种问题",
    schema: z.object({
      query: z.string().describe("用户的查询内容"),
    }),
  }
);

// 创建AI模型和代理
console.log('🤖 初始化AI模型...');
const model = {}

console.log('🔧 创建ReAct代理...');
const agent = createReactAgent({
  llm: model,
  tools: [searchTool],
});

console.log('✅ AI代理初始化完成');

// API路由 - 处理聊天请求
app.post('/api/chat', async (req, res) => {
  const startTime = Date.now();
  console.log('\n🚀 ===== 新的聊天请求开始 =====');
  
  try {
    const { message } = req.body;
    
    if (!message || typeof message !== 'string') {
      console.log('❌ 无效的消息内容');
      return res.status(400).json({ 
        error: '请提供有效的消息内容' 
      });
    }

    console.log('📨 收到用户消息:', message);
    console.log('⏰ 请求时间:', new Date().toISOString());

    // 调用LangGraph代理
    console.log('🤖 开始调用AI代理...');
    const invokeStartTime = Date.now();
    
    const result = await agent.invoke({
      messages: [
        {
          role: "user",
          content: message,
        },
      ],
    });

    console.log('🔍 代理响应:', result);

    const invokeEndTime = Date.now();
    console.log('⏱️ 代理调用耗时:', invokeEndTime - invokeStartTime, 'ms');

    console.log('📋 代理完整响应:');
    console.log(JSON.stringify(result, null, 2));

    // 提取最后一条消息作为响应
    const lastMessage = result.messages[result.messages.length - 1];
    const response = lastMessage.content;
    
    console.log('💬 最终响应内容:', response);
    console.log('📊 消息总数:', result.messages.length);

    const totalTime = Date.now() - startTime;
    console.log('⏱️ 总处理时间:', totalTime, 'ms');
    console.log('✅ ===== 聊天请求处理完成 =====\n');

    res.json({ 
      success: true,
      response: response,
      timestamp: new Date().toISOString(),
      debug: {
        totalTime: totalTime,
        messageCount: result.messages.length,
        invokeTime: invokeEndTime - invokeStartTime
      }
    });

  } catch (error) {
    const totalTime = Date.now() - startTime;
    console.error('❌ 处理聊天请求时出错:', error);
    console.error('⏱️ 错误发生时间:', totalTime, 'ms');
    console.error('🔍 错误详情:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    console.log('❌ ===== 聊天请求处理失败 =====\n');
    
    res.status(500).json({ 
      error: '服务器内部错误，请稍后重试',
      details: error.message,
      debug: {
        totalTime: totalTime,
        errorType: error.name
      }
    });
  }
});

// 健康检查端点
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'LangGraph Demo API'
  });
});

// 调试信息端点
app.get('/api/debug', (req, res) => {
  res.json({
    model: {
      name: model.model,
      baseURL: model.configuration?.baseURL,
      verbose: model.verbose
    },
    tools: [
      {
        name: 'search',
        description: '搜索工具，用于回答用户的各种问题'
      }
    ],
    agent: {
      type: 'ReAct Agent',
      toolsCount: 1
    },
    timestamp: new Date().toISOString()
  });
});

// 根路由 - 提供前端页面
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 LangGraph演示服务器运行在 http://localhost:${PORT}`);
  console.log(`📝 请确保已设置 ANTHROPIC_API_KEY 环境变量`);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n👋 正在关闭服务器...');
  process.exit(0);
});
