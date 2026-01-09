import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';

// Connect to the Python backend
const socket = io('http://localhost:5000');

const Editor = ({ username }) => {
  const [text, setText] = useState("");

  useEffect(() => {
    // 1. Load initial data
    socket.on('init-document', (data) => setText(data));

    // 2. Listen for updates from other users
    socket.on('update-content', (newText) => {
      setText(newText);
    });

    return () => socket.off();
  }, []);

  const handleChange = (e) => {
    const newText = e.target.value;
    
    // Bonus: Read-Your-Writes Guarantee
    // We update the local state immediately so the user sees their own typing instantly
    setText(newText);

    // Sync change to the server
    socket.emit('edit-document', { newContent: newText, user: username });
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>Real-Time Editor</h2>
      <p>Logged in as: <strong>{username}</strong></p>
      <textarea
        style={{ width: '100%', height: '400px', fontSize: '16px', padding: '10px' }}
        value={text}
        onChange={handleChange}
        placeholder="Start collaborating..."
      />
    </div>
  );
};

export default Editor;