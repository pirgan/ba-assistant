import { useState, useRef, useEffect } from 'react'
import OpenAI from 'openai'
import './App.css'

function App() {
  const [systemPrompt, setSystemPrompt] = useState('You are a helpful Business Analyst Assistant.')
  const [userPrompt, setUserPrompt] = useState('')
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showNewChatConfirm, setShowNewChatConfirm] = useState(false)
  const [chatHistory, setChatHistory] = useState([])
  const [currentChatId, setCurrentChatId] = useState(null)
  const [showSidebar, setShowSidebar] = useState(true)
  const messagesEndRef = useRef(null)
  const chatInputRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto'
      chatInputRef.current.style.height = `${Math.min(chatInputRef.current.scrollHeight, 120)}px`
    }
  }, [userPrompt])

  const handleSendMessage = async () => {
    if (!userPrompt.trim() || isLoading) return

    const userMessage = {
      role: 'user',
      content: userPrompt.trim()
    }

    // Add user message to chat
    setMessages(prev => {
      const updated = [...prev, userMessage]
      // Set chat ID if this is the first message
      if (prev.length === 0 && !currentChatId) {
        setCurrentChatId(Date.now())
      }
      return updated
    })
    const promptToSend = userPrompt.trim()
    setUserPrompt('')
    setIsLoading(true)
    
    // Reset textarea height
    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto'
    }

    try {
      const apiKey = import.meta.env.VITE_OPENAI_API_KEY
      if (!apiKey) {
        throw new Error('OpenAI API key is not configured. Please set VITE_OPENAI_API_KEY in your .env file.')
      }

      const openai = new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true
      })

      // Build messages array with system prompt and conversation history
      const apiMessages = [
        {
          role: 'system',
          content: systemPrompt
        },
        ...messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        {
          role: 'user',
          content: promptToSend
        }
      ]

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: apiMessages
      })

      const assistantMessage = {
        role: 'assistant',
        content: response.choices[0].message.content
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (err) {
      console.error('Error:', err)
      let errorContent = 'Unable to access AI. Please check your API key and try again.'
      if (err.message && err.message.includes('API key')) {
        errorContent = err.message
      }
      const errorMessage = {
        role: 'assistant',
        content: errorContent
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleNewChat = () => {
    setShowNewChatConfirm(true)
  }

  const saveCurrentChat = () => {
    if (messages.length > 0) {
      const chatTitle = messages.find(m => m.role === 'user')?.content?.substring(0, 50) || 'New Chat'
      const chatToSave = {
        id: currentChatId || Date.now(),
        title: chatTitle,
        messages: [...messages],
        timestamp: new Date().toISOString()
      }

      setChatHistory(prev => {
        const filtered = prev.filter(chat => chat.id !== currentChatId)
        const updated = [chatToSave, ...filtered].slice(0, 5)
        return updated
      })
    }
  }

  const confirmNewChat = () => {
    saveCurrentChat()
    setMessages([])
    setUserPrompt('')
    setCurrentChatId(null)
    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto'
    }
    setShowNewChatConfirm(false)
  }

  const loadChat = (chatId) => {
    saveCurrentChat()
    const chat = chatHistory.find(c => c.id === chatId)
    if (chat) {
      setMessages(chat.messages)
      setCurrentChatId(chat.id)
      setUserPrompt('')
    }
  }

  const deleteChat = (chatId, e) => {
    e.stopPropagation()
    setChatHistory(prev => prev.filter(chat => chat.id !== chatId))
    if (currentChatId === chatId) {
      setMessages([])
      setCurrentChatId(null)
      setUserPrompt('')
    }
  }

  const cancelNewChat = () => {
    setShowNewChatConfirm(false)
  }

  return (
    <div className="app-container">
      <div className="chat-header">
        <div className="header-left">
          <button 
            className="sidebar-toggle"
            onClick={() => setShowSidebar(!showSidebar)}
            aria-label="Toggle sidebar"
            title="Toggle chat history"
          >
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <h1>Chat Assistant</h1>
        </div>
        <div className="header-buttons">
          <button 
            className="new-chat-button"
            onClick={handleNewChat}
            aria-label="New Chat"
            title="Start a new chat"
          >
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <path d="M12 5v14M5 12h14"></path>
            </svg>
            <span>New Chat</span>
          </button>
          <button 
            className="settings-button"
            onClick={() => setShowSettings(!showSettings)}
            aria-label="Settings"
            title="Settings"
          >
            <svg 
              width="24" 
              height="24" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
        </div>
      </div>

      <div className="main-content">
        {showSidebar && (
          <div className="sidebar">
            <div className="sidebar-header">
              <h3>Chat History</h3>
            </div>
            <div className="sidebar-content">
              {chatHistory.length === 0 ? (
                <div className="sidebar-empty">
                  <p>No previous chats</p>
                </div>
              ) : (
                <div className="chat-list">
                  {chatHistory.map((chat) => (
                    <div
                      key={chat.id}
                      className={`chat-item ${currentChatId === chat.id ? 'active' : ''}`}
                      onClick={() => loadChat(chat.id)}
                    >
                      <div className="chat-item-content">
                        <div className="chat-item-title">{chat.title}</div>
                        <div className="chat-item-time">
                          {new Date(chat.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        className="chat-item-delete"
                        onClick={(e) => deleteChat(chat.id, e)}
                        aria-label="Delete chat"
                        title="Delete chat"
                      >
                        <svg 
                          width="16" 
                          height="16" 
                          viewBox="0 0 24 24" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="2" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                        >
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="chat-container">
          <div className="messages-container">
            {messages.length === 0 && (
              <div className="welcome-message">
                <p>Start a conversation by typing a message below.</p>
                <p className="hint">Click the settings icon to configure the system prompt.</p>
              </div>
            )}
            {messages.map((message, index) => (
              <div 
                key={index} 
                className={`message ${message.role === 'user' ? 'user-message' : 'assistant-message'}`}
              >
                <div className="message-content">
                  {message.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="message assistant-message">
                <div className="message-content">
                  <div className="loading-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="input-container">
            <textarea
              ref={chatInputRef}
              className="chat-input"
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message here... (Press Enter to send, Shift+Enter for new line)"
              rows="1"
              disabled={isLoading}
            />
            <button 
              className="send-button"
              onClick={handleSendMessage}
              disabled={isLoading || !userPrompt.trim()}
              aria-label="Send message"
            >
              <svg 
                width="20" 
                height="20" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {showSettings && (
        <div className="settings-modal">
          <div className="settings-content">
            <div className="settings-header">
              <h2>System Prompt Settings</h2>
              <button 
                className="close-button"
                onClick={() => setShowSettings(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <textarea
              className="system-prompt-input"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Enter system prompt here..."
              rows="6"
            />
            <div className="settings-footer">
              <button 
                className="save-button"
                onClick={() => setShowSettings(false)}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showNewChatConfirm && (
        <div 
          className="confirm-modal"
          onClick={cancelNewChat}
        >
          <div 
            className="confirm-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="confirm-header">
              <h2>Start New Chat?</h2>
            </div>
            <div className="confirm-body">
              <p>Are you sure you want to start a new chat? This will clear the current conversation.</p>
            </div>
            <div className="confirm-footer">
              <button 
                className="cancel-button"
                onClick={cancelNewChat}
              >
                Cancel
              </button>
              <button 
                className="confirm-button"
                onClick={confirmNewChat}
              >
                Start New Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
