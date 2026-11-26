
import { useState, useEffect } from "react";

import {
  Bot,
  Plus,
  Send,
  MessageSquare,
  Settings,
  Menu,
  Trash2,
  LogOut
} from "lucide-react";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";
import Auth from "./Auth";

import {
  checkBackendHealth,
  sendChatMessage
} from "./api";

import "./App.css";

function App() {
  // Firebase authentication
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Backend connection
  const [backendStatus, setBackendStatus] = useState("Checking...");

  // Dashboard states
  const [message, setMessage] = useState("");
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // AI states
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");

  // Firebase authentication listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Backend health check
  useEffect(() => {
    checkBackendHealth()
      .then((data) => {
        setBackendStatus(
          data.status === "healthy" ? "Connected" : "Unavailable"
        );
      })
      .catch(() => {
        setBackendStatus("Disconnected");
      });
  }, []);

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      alert("Logout failed: " + error.message);
    }
  };

  // Create new chat
  const createNewChat = () => {
    if (isSending) return;

    const newChat = {
      id: Date.now(),
      title: "New Chat",
      messages: []
    };

    setChats((prev) => [newChat, ...prev]);
    setActiveChat(newChat.id);
    setShowSettings(false);
    setSidebarOpen(false);
    setChatError("");
  };

  // Send message to Gemini AI
  const sendMessage = async () => {
    const userMessage = message.trim();

    if (!userMessage || isSending) return;

    let chatId = activeChat;

    // Create a new chat automatically
    if (!chatId) {
      chatId = Date.now();

      const newChat = {
        id: chatId,
        title: userMessage.slice(0, 25),
        messages: [
          { role: "user", text: userMessage }
        ]
      };

      setChats((prev) => [newChat, ...prev]);
      setActiveChat(chatId);
    } else {
      // Add user message to existing chat
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                title:
                  chat.messages.length === 0
                    ? userMessage.slice(0, 25)
                    : chat.title,
                messages: [
                  ...chat.messages,
                  { role: "user", text: userMessage }
                ]
              }
            : chat
        )
      );
    }

    setMessage("");
    setChatError("");
    setShowSettings(false);
    setIsSending(true);

    try {
      // Call FastAPI + Gemini
      const data = await sendChatMessage(userMessage);

      // Display AI response
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    text: data.reply
                  }
                ]
              }
            : chat
        )
      );
    } catch (error) {
      console.error("viAgent AI error:", error);

      setChatError(error.message);

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    text: "Sorry! I couldn't generate a response. " +
                      error.message
                  }
                ]
              }
            : chat
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  // Delete chat
  const deleteChat = (id) => {
    if (isSending) return;

    setChats((prev) => prev.filter((chat) => chat.id !== id));

    if (activeChat === id) {
      setActiveChat(null);
    }
  };

  const currentChat = chats.find(
    (chat) => chat.id === activeChat
  );

  // Authentication loading
  if (authLoading) {
    return (
      <div className="auth-container">
        <h2 style={{ color: "white" }}>Loading viAgent...</h2>
      </div>
    );
  }

  // Login page
  if (!user) {
    return <Auth />;
  }

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="logo">
          <div className="logo-icon">
            <Bot size={25} />
          </div>
          <h2>viAgent</h2>
        </div>

        <button
          className="new-chat"
          onClick={createNewChat}
          disabled={isSending}
        >
          <Plus size={18} /> New Chat
        </button>

        <div className="sidebar-section">

          <p className="section-title">WORKSPACE</p>

          <div
            className="sidebar-item active"
            onClick={() => {
              setShowSettings(false);
              setSidebarOpen(false);
            }}
          >
            <MessageSquare size={18} /> Chat
          </div>

          <div
            className={`sidebar-item ${showSettings ? "active" : ""}`}
            onClick={() => {
              setShowSettings(true);
              setSidebarOpen(false);
            }}
          >
            <Settings size={18} /> Settings
          </div>

          <p className="section-title history-title">
            CHAT HISTORY
          </p>

          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`history-item ${
                activeChat === chat.id ? "selected" : ""
              }`}
            >
              <span
                onClick={() => {
                  if (isSending) return;

                  setActiveChat(chat.id);
                  setShowSettings(false);
                  setSidebarOpen(false);
                }}
              >
                {chat.title}
              </span>

              <button
                className="delete-button"
                onClick={() => deleteChat(chat.id)}
                title="Delete chat"
                disabled={isSending}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

        </div>

        {/* User profile */}
        <div className="profile">

          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt="Profile"
              className="avatar"
            />
          ) : (
            <div className="avatar">
              {(user.displayName || user.email || "U")
                .charAt(0)
                .toUpperCase()}
            </div>
          )}

          <div className="profile-details">
            <h4>{user.displayName || "viAgent User"}</h4>
            <p>{user.email}</p>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            title="Logout"
          >
            <LogOut size={18} />
          </button>

        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="topbar">

          <button
            className="menu-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu size={21} />
          </button>

          <span>
            {showSettings ? "Settings" : "AI Assistant"}
          </span>

          <span className="online-status">
            ● Backend: {backendStatus}
          </span>

        </header>

        {/* Settings page */}
        {showSettings ? (

          <section className="settings-area">

            <h2>Settings</h2>
            <p>viAgent account settings</p>

            <div className="settings-card">

              <h3>Profile</h3>
              <p>{user.displayName || "viAgent User"}</p>
              <p>{user.email}</p>
              <p>Authentication: Firebase</p>
              <p>Backend: {backendStatus}</p>
              <p>AI Provider: Google Gemini</p>

              <button
                className="logout-button"
                onClick={handleLogout}
              >
                <LogOut size={16} /> Logout
              </button>

            </div>

            <button
              className="new-chat"
              onClick={() => setShowSettings(false)}
            >
              Back to Chat
            </button>

          </section>

        ) : (

          <>

            {/* Chat messages */}
            <section className="chat-area">

              {!currentChat || currentChat.messages.length === 0 ? (

                <div className="welcome-section">

                  <div className="welcome-icon">
                    <Bot size={38} />
                  </div>

                  <h1>Welcome to viAgent</h1>

                  <p>
                    Your intelligent AI assistant.
                    <br />
                    Ask anything and start your conversation.
                  </p>

                </div>

              ) : (

                <div className="messages">

                  {currentChat.messages.map((msg, index) => (

                    <div
                      key={index}
                      className={`message ${msg.role}`}
                    >

                      <strong>
                        {msg.role === "user" ? "You" : "viAgent"}
                      </strong>

                      <p>{msg.text}</p>

                    </div>

                  ))}

                  {/* Thinking indicator */}
                  {isSending && (

                    <div className="message assistant">
                      <strong>viAgent</strong>
                      <p>Thinking... Please wait.</p>
                    </div>

                  )}

                </div>

              )}

            </section>

            {/* Chat input */}
            <div className="input-container">

              <div className="input-box">

                <input
                  type="text"
                  placeholder="Message viAgent..."
                  value={message}
                  disabled={isSending}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      sendMessage();
                    }
                  }}
                />

                <button
                  className="send-button"
                  onClick={sendMessage}
                  disabled={!message.trim() || isSending}
                >
                  <Send size={19} />
                </button>

              </div>

              {chatError && (
                <p className="input-note" role="alert">
                  Error: {chatError}
                </p>
              )}

              <p className="input-note">
                {isSending
                  ? "viAgent is thinking..."
                  : "Powered by Google Gemini AI"}
              </p>

            </div>

          </>

        )}

      </main>
    </div>
  );
}

export default App;
