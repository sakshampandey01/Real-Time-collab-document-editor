// App.js - Logic & Socket Management
import io from 'socket.io-client';

// Initialize socket connection to the Python backend
export const socket = io('http://localhost:5000', {
  transports: ['websocket'],
  upgrade: false
});

// AUTH & PRESENCE LOGIC
export const loginUser = (username, setUser) => {
  localStorage.setItem('collab_user', username); // Save session
  setUser(username);
  socket.emit('login', username);
};

export const logoutUser = () => {
  if (window.confirm("Are you sure you want to log out?")) {
    localStorage.removeItem('collab_user'); // Clear session
    window.location.reload(); // Reset app state
  }
};

// DOCUMENT CRUD LOGIC
export const createDoc = (username) => {
  socket.emit('create_doc', { title: "Untitled", user: username });
};

export const deleteDoc = (docId) => {
  if (window.confirm("Permanently delete this document?")) {
    socket.emit('delete_doc', docId); //
  }
};

export const syncContent = (id, content) => {
  socket.emit('edit_doc', { id, content }); // Real-time sync event
};

// CHAT LOGIC
export const sendChatMessage = (username, text) => {
  if (text.trim()) {
    socket.emit('send_message', { user: username, text });
  }
};