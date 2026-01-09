import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { Plus, Trash2, FileText, User, LogOut, Download, Menu, Users, MessageSquare, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { jsPDF } from 'jspdf';

const socket = io('http://localhost:5000');

function App() {
  const [user, setUser] = useState(localStorage.getItem('collab_user') || "");
  const [docs, setDocs] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [chat, setChat] = useState([]);
  const [msgInput, setMsgInput] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (user) socket.emit('login', user);
    socket.on('init_docs', (data) => setDocs(data));
    socket.on('docs_updated', (data) => setDocs(data));
    socket.on('presence_update', (users) => setOnlineUsers(users));
    socket.on('init_chat', (msgs) => setChat(msgs));
    socket.on('new_message', (msg) => setChat(prev => [...prev, msg]));
    socket.on('sync_content', (data) => {
      setDocs(prev => prev.map(d => d.id === data.id ? { ...d, content: data.content } : d));
    });
    return () => socket.off();
  }, [user]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  const activeDoc = docs.find(d => d.id === activeId);

  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.text(activeDoc.title, 20, 20);
    doc.text(activeDoc.content, 20, 40, { maxWidth: 170 });
    doc.save(`${activeDoc.title}.pdf`);
  };

  if (!user) {
    return (
      <div className="h-screen bg-black flex items-center justify-center p-6">
        <div className="bg-neutral-900 p-8 rounded-3xl border border-white/10 w-full max-w-sm">
          <h2 className="text-white text-2xl font-bold mb-6 text-center">Join Workspace</h2>
          <input className="w-full p-4 bg-neutral-800 rounded-xl text-white outline-none border border-white/5 focus:border-blue-500 transition-all"
            placeholder="Your Full Name" onKeyDown={(e) => e.key === 'Enter' && (localStorage.setItem('collab_user', e.target.value), setUser(e.target.value))} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-neutral-400 font-sans overflow-hidden">
      {/* SIDEBAR */}
      <aside className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-40 w-72 h-full bg-black border-r border-white/5 flex flex-col transition-transform`}>
        <div className="p-6 flex justify-between items-center border-b border-white/5">
          <span className="text-white font-bold text-xs uppercase opacity-50 tracking-widest">Workspace</span>
          <button onClick={() => socket.emit('create_doc', { title: "Untitled", user })} className="text-blue-500 hover:bg-white/5 p-1 rounded-lg transition-colors"><Plus size={20}/></button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {docs.map(doc => (
            <div key={doc.id} onClick={() => { setActiveId(doc.id); setIsSidebarOpen(false); }}
              className={`group flex items-center justify-between p-3 rounded-xl mb-1 transition-all ${activeId === doc.id ? 'bg-white/5 text-white shadow-lg' : 'hover:bg-white/5'}`}>
              <div className="flex items-center gap-3 truncate">
                <FileText size={16} className={activeId === doc.id ? 'text-blue-500' : 'text-neutral-600'}/>
                <span className="text-sm font-medium truncate">{doc.title}</span>
              </div>
              <button onClick={(e) => { e.stopPropagation(); socket.emit('delete_doc', doc.id); }} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500"><Trash2 size={14}/></button>
            </div>
          ))}
        </div>

        {/* PRESENCE WITH TOOLTIPS */}
        <div className="p-4 bg-white/5 mx-3 mb-3 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2 mb-3 text-[10px] font-bold uppercase tracking-widest opacity-50"><Users size={12}/> Collaborators</div>
          <div className="flex -space-x-2">
            {onlineUsers.map((u, i) => (
              <div key={i} className="group relative">
                <div className="h-8 w-8 rounded-full ring-2 ring-black bg-blue-600 flex items-center justify-center text-white text-[10px] font-black border border-white/10 uppercase cursor-help">{u[0]}</div>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-white text-black text-[10px] font-bold rounded shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">{u}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 border-t border-white/5 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold uppercase">{user[0]}</div>
          <span className="text-xs font-semibold text-white truncate flex-1">{user}</span>
          <button onClick={() => setIsChatOpen(!isChatOpen)} className="text-neutral-500 hover:text-white transition-colors relative">
            <MessageSquare size={18}/>
            {chat.length > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse"/>}
          </button>
        </div>
      </aside>

      {/* EDITOR */}
      <main className="flex-1 flex flex-col bg-[#0a0a0a]">
        <header className="p-4 border-b border-white/5 flex justify-between items-center px-10">
          <button className="md:hidden" onClick={() => setIsSidebarOpen(true)}><Menu size={20}/></button>
          <div className="ml-auto flex gap-3">
            {activeId && <button onClick={downloadPDF} className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-bold transition-all"><Download size={14}/> PDF</button>}
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeDoc ? (
            <motion.div key={activeId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col p-8 md:p-20 max-w-4xl mx-auto w-full overflow-y-auto">
              <input className="bg-transparent text-5xl md:text-7xl font-black text-white outline-none mb-10 tracking-tighter"
                value={activeDoc.title} onChange={(e) => socket.emit('rename_doc', { id: activeId, title: e.target.value })} />
              <textarea className="flex-1 bg-transparent text-xl leading-relaxed outline-none resize-none text-neutral-400 font-medium pb-20"
                value={activeDoc.content} onChange={(e) => {
                  const val = e.target.value;
                  setDocs(docs.map(d => d.id === activeId ? { ...d, content: val } : d));
                  socket.emit('edit_doc', { id: activeId, content: val });
                }} placeholder="Start typing together..." />
            </motion.div>
          ) : (
            <div className="flex-1 flex items-center justify-center opacity-5"><FileText size={120}/></div>
          )}
        </AnimatePresence>
      </main>

      {/* CHAT WINDOW */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} className="w-80 bg-neutral-900 border-l border-white/5 flex flex-col shadow-2xl z-50">
            <div className="p-4 border-b border-white/5 font-bold text-white flex justify-between">Team Chat <button onClick={() => setIsChatOpen(false)} className="text-white/20 hover:text-white">×</button></div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chat.map((m, i) => (
                <div key={i} className={m.user === user ? 'text-right' : 'text-left'}>
                  <div className="text-[10px] font-bold text-blue-500 mb-1">{m.user}</div>
                  <div className={`inline-block p-2 rounded-2xl text-sm ${m.user === user ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-300'}`}>{m.text}</div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-4 border-t border-white/5 flex gap-2">
              <input className="flex-1 bg-neutral-800 p-2 rounded-lg text-sm outline-none border border-white/5" value={msgInput} 
                onChange={(e) => setMsgInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (socket.emit('send_message', {user, text: msgInput}), setMsgInput(""))} />
              <button onClick={() => (socket.emit('send_message', {user, text: msgInput}), setMsgInput(""))} className="p-2 bg-blue-600 rounded-lg text-white"><Send size={16}/></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;