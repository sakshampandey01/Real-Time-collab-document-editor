import React, { useEffect, useState, useRef } from 'react';

function App() {
  const [content, setContent] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isLoggedIn) return;

    // Connect to the Python Backend
    socketRef.current = new WebSocket("ws://localhost:8000/ws");

    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      // Update the screen based on the type of message received
      if (data.type === "update" || data.type === "clear") {
        setContent(data.content);
      }
    };

    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, [isLoggedIn]);

  const handleChange = (e) => {
    const value = e.target.value;
    setContent(value);
    // Tell the server we edited the text
    socketRef.current.send(JSON.stringify({ 
      type: "edit", 
      content: value 
    }));
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete the entire document?")) {
      // Tell the server to delete everything
      socketRef.current.send(JSON.stringify({ type: "delete" }));
    }
  };

  const handleLogout = () => {
    // 1. Close the connection
    if (socketRef.current) socketRef.current.close();
    // 2. Update the UI state
    setIsLoggedIn(false);
  };

  // UI for the Logged Out state
  if (!isLoggedIn) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: '100px' }}>
        <h2>Session Ended</h2>
        <button onClick={() => setIsLoggedIn(true)} style={buttonStyle}>Login Again</button>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>CollabDoc 1.0</h1>
        <div>
          <button onClick={handleDelete} style={{ ...buttonStyle, backgroundColor: '#e74c3c' }}>Delete Content</button>
          <button onClick={handleLogout} style={buttonStyle}>Logout</button>
        </div>
      </header>

      <textarea
        value={content}
        onChange={handleChange}
        placeholder="Start collaborating..."
        style={{
          width: '100%',
          height: '500px',
          padding: '20px',
          fontSize: '16px',
          borderRadius: '8px',
          border: '1px solid #ccc',
          marginTop: '20px'
        }}
      />
    </div>
  );
}

// Simple styling object
const buttonStyle = {
  padding: '10px 20px',
  marginLeft: '10px',
  cursor: 'pointer',
  borderRadius: '5px',
  border: 'none',
  fontWeight: 'bold',
  backgroundColor: '#34495e',
  color: 'white'
};

export default App;