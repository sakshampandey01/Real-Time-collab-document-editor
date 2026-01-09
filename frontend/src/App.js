import React, { useState } from 'react';
import Login from './Login';
import Editor from './Editor';

function App() {
  const [user, setUser] = useState(localStorage.getItem('user'));

  const handleLogin = (username) => {
    localStorage.setItem('user', username);
    setUser(username);
  };

  return (
    <div className="App">
      {!user ? (
        <Login onLogin={handleLogin} />
      ) : (
        <Editor username={user} />
      )}
    </div>
  );
}

export default App;