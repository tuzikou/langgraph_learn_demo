// DOM元素
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const messagesContainer = document.getElementById('messages');
const statusElement = document.getElementById('status');
const connectionStatus = document.getElementById('connectionStatus');
const connectionText = document.getElementById('connectionText');
const buttonText = document.querySelector('.button-text');
const loadingSpinner = document.querySelector('.loading-spinner');

// 状态管理
let isConnected = false;
let isProcessing = false;

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    checkConnection();
    setupEventListeners();
});

// 设置事件监听器
function setupEventListeners() {
    // 发送按钮点击事件
    sendButton.addEventListener('click', sendMessage);
    
    // 输入框键盘事件
    messageInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // 输入框内容变化事件
    messageInput.addEventListener('input', function() {
        const hasContent = messageInput.value.trim().length > 0;
        sendButton.disabled = !hasContent || isProcessing;
    });
}

// 检查服务器连接状态
async function checkConnection() {
    try {
        const response = await fetch('/api/health');
        if (response.ok) {
            updateConnectionStatus(true);
        } else {
            updateConnectionStatus(false);
        }
    } catch (error) {
        updateConnectionStatus(false);
    }
}

// 更新连接状态
function updateConnectionStatus(connected) {
    isConnected = connected;
    
    if (connected) {
        connectionStatus.className = 'status-dot connected';
        connectionText.textContent = '已连接';
        statusElement.textContent = '就绪';
    } else {
        connectionStatus.className = 'status-dot error';
        connectionText.textContent = '连接失败';
        statusElement.textContent = '服务器连接失败';
    }
}

// 发送消息
async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message || isProcessing) {
        return;
    }
    
    if (!isConnected) {
        showError('服务器连接失败，请检查网络连接');
        return;
    }
    
    // 设置处理状态
    setProcessingState(true);
    
    // 添加用户消息到界面
    addMessage(message, 'user');
    
    // 清空输入框
    messageInput.value = '';
    sendButton.disabled = true;
    
    try {
        // 发送请求到后端
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: message })
        });
        
        const data = await response.json();
        
        if (response.ok && data.success) {
            // 添加AI回复到界面
            addMessage(data.response, 'assistant');
            statusElement.textContent = '消息已发送';
        } else {
            // 处理错误
            const errorMsg = data.error || '发送消息失败';
            showError(errorMsg);
        }
        
    } catch (error) {
        console.error('发送消息时出错:', error);
        showError('网络错误，请稍后重试');
    } finally {
        // 恢复处理状态
        setProcessingState(false);
    }
}

// 设置处理状态
function setProcessingState(processing) {
    isProcessing = processing;
    
    if (processing) {
        sendButton.disabled = true;
        messageInput.disabled = true;
        buttonText.style.display = 'none';
        loadingSpinner.style.display = 'inline';
        statusElement.textContent = 'AI正在思考...';
    } else {
        sendButton.disabled = false;
        messageInput.disabled = false;
        buttonText.style.display = 'inline';
        loadingSpinner.style.display = 'none';
        statusElement.textContent = '就绪';
        
        // 重新检查输入框内容
        const hasContent = messageInput.value.trim().length > 0;
        sendButton.disabled = !hasContent;
    }
}

// 添加消息到界面
function addMessage(content, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    if (type === 'user') {
        contentDiv.textContent = content;
    } else {
        // 处理AI回复，支持简单的Markdown格式
        contentDiv.innerHTML = formatMessage(content);
    }
    
    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);
    
    // 滚动到底部
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// 格式化消息内容（简单的Markdown支持）
function formatMessage(content) {
    return content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`(.*?)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

// 显示错误消息
function showError(message) {
    addMessage(`❌ ${message}`, 'system');
    statusElement.textContent = '发生错误';
}

// 定期检查连接状态
setInterval(checkConnection, 30000); // 每30秒检查一次

// 页面可见性变化时检查连接
document.addEventListener('visibilitychange', function() {
    if (!document.hidden) {
        checkConnection();
    }
});
