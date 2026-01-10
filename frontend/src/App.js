import io from 'socket.io-client';

// Initialize socket connection
export const socket = io('http://localhost:5000', {
  transports: ['websocket'],
  upgrade: false
});

// AUTH
export const loginUser = (username, setUser) => {
  localStorage.setItem('collab_user', username); //
  setUser(username);
  socket.emit('login', username);
};

export const logoutUser = () => {
  if (window.confirm("Are you sure you want to log out?")) {
    localStorage.removeItem('collab_user'); //
    window.location.reload(); 
  }
};

// DOCS CRUD
export const createDoc = (username) => {
  socket.emit('create_doc', { title: "Untitled", user: username });
};

export const deleteDoc = (docId) => {
  if (window.confirm("Permanently delete this document?")) {
    socket.emit('delete_doc', docId); //
  }
};

// REAL-TIME SYNC
export const syncContent = (id, content) => {
  socket.emit('edit_doc', { id, content }); //
};

// CHAT
export const sendChatMessage = (username, text) => {
  if (text.trim()) {
    socket.emit('send_message', { user: username, text });
  }
};