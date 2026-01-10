import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, FileText, LogOut, Download, MessageSquare, Send, X, Users, Menu, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { jsPDF } from 'jspdf';
import { 
  socket, loginUser, logoutUser, createDoc, deleteDoc, syncContent, sendChatMessage 
} from './App.js';

function App() {
  const [user, setUser] = useState(localStorage.getItem('collab_user') || "");
  const [docs, setDocs] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [chat, setChat] = useState([]);
  const [msgInput, setMsgInput] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // NEW: State for switching sidebar tabs
  const [sidebarTab, setSidebarTab] = useState("docs"); // "docs" or "team"
  
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (user) {
      socket.emit('login', user); //

      const handleInitDocs = (data) => setDocs(data);
      const handleDocsUpdate = (data) => setDocs(data);
      const handlePresence = (users) => setOnlineUsers([...new Set(users)]);
      const handleInitChat = (msgs) => setChat(msgs);
      const handleNewMessage = (msg) => setChat(prev => [...prev, msg]);
      
      const handleSync = (data) => {
        setDocs(prevDocs => 
          prevDocs.map(d => String(d.id) === String(data.id) ? { ...d, content: data.content } : d)
        );
      };

      socket.on('init_docs', handleInitDocs);
      socket.on('docs_updated', handleDocsUpdate);
      socket.on('presence_update', handlePresence);
      socket.on('init_chat', handleInitChat);
      socket.on('new_message', handleNewMessage);
      socket.on('sync_content', handleSync);

      return () => {
        socket.off('init_docs', handleInitDocs);
        socket.off('docs_updated', handleDocsUpdate);
        socket.off('presence_update', handlePresence);
        socket.off('init_chat', handleInitChat);
        socket.off('new_message', handleNewMessage);
        socket.off('sync_content', handleSync);
      };
    }
  }, [user]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  const activeDoc = docs.find(d => String(d.id) === String(activeId));

  const downloadPDF = () => {
    if (!activeDoc) return;
    const doc = new jsPDF();
    doc.text(activeDoc.title, 20, 20);
    doc.text(activeDoc.content, 20, 40, { maxWidth: 170 });
    doc.save(`${activeDoc.title}.pdf`);
  };

  if (!user) {
    return (
      <div className="h-screen bg-black flex items-center justify-center p-6">
        <div className="bg-neutral-900 p-8 rounded-3xl border border-white/10 w-full max-w-sm shadow-2xl">
          <h2 className="text-white text-2xl font-bold mb-6 text-center">Join Workspace</h2>
          <input className="w-full p-4 bg-neutral-800 rounded-xl text-white outline-none border border-white/5 focus:border-blue-500"
            placeholder="Your Name" onKeyDown={(e) => e.key === 'Enter' && loginUser(e.target.value, setUser)} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-neutral-400 font-sans overflow-hidden">
      {/* SIDEBAR */}
      <aside className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-40 w-72 h-full bg-black border-r border-white/5 flex flex-col transition-transform`}>
        
        {/* NEW: Sidebar Tabs */}
        <div className="p-4 border-b border-white/5">
          <div className="flex bg-neutral-900 rounded-lg p-1 border border-white/5">
            <button 
              onClick={() => setSidebarTab("docs")}
              className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all ${sidebarTab === "docs" ? "bg-blue-600 text-white shadow" : "text-neutral-500 hover:text-white"}`}
            >
              Files
            </button>
            <button 
              onClick={() => setSidebarTab("team")}
              className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-md transition-all ${sidebarTab === "team" ? "bg-blue-600 text-white shadow" : "text-neutral-500 hover:text-white"}`}
            >
              Team ({onlineUsers.length})
            </button>
          </div>
        </div>

        {/* SIDEBAR CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-3">
          
          {/* TAB 1: DOCUMENTS LIST */}
          {sidebarTab === "docs" && (
            <>
              <div className="flex justify-between items-center mb-2 px-2">
                <span className="text-xs font-bold uppercase opacity-40">All Documents</span>
                <button onClick={() => createDoc(user)} className="text-blue-500 hover:bg-white/5 p-1 rounded-lg"><Plus size={16}/></button>
              </div>
              
              <div className="space-y-1">
                {docs.map(doc => (
                  <div key={doc.id} onClick={() => { setActiveId(doc.id); setIsSidebarOpen(false); }}
                    className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${String(activeId) === String(doc.id) ? 'bg-white/5 text-white shadow-lg' : 'hover:bg-white/5'}`}>
                    <div className="flex items-center gap-3 truncate">
                      <FileText size={16} className={String(activeId) === String(doc.id) ? 'text-blue-500' : 'text-neutral-600'}/>
                      <span className="text-sm font-medium truncate">{doc.title}</span>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); deleteDoc(doc.id); }} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500"><Trash2 size={14}/></button>
                  </div>
                ))}
                {docs.length === 0 && <div className="text-center py-10 opacity-20 text-xs">No documents yet</div>}
              </div>
            </>
          )}

          {/* TAB 2: COLLABORATORS LIST (NEW) */}
          {sidebarTab === "team" && (
            <div className="space-y-1">
              <div className="px-2 mb-2 text-xs font-bold uppercase opacity-40">Live Users</div>
              {onlineUsers.map((u, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5">
                  <div className="relative">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold uppercase">{u[0]}</div>
                    <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-[#0a0a0a] rounded-full"></div>
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-bold text-white">{u}</div>
                    <div className="text-[10px] text-green-500 uppercase font-bold tracking-wider">Online</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BOTTOM ACTIONS */}
        <div className="p-4 border-t border-white/5 flex flex-col gap-2">
           <button onClick={() => setIsChatOpen(!isChatOpen)} className="flex items-center gap-3 p-3 text-white hover:bg-white/5 rounded-xl transition-all font-bold text-xs uppercase tracking-widest"><MessageSquare size={16}/> Chat</button>
           <button onClick={logoutUser} className="flex items-center gap-3 p-3 text-red-500 hover:bg-red-500/10 rounded-xl transition-all font-bold text-xs uppercase tracking-widest"><LogOut size={16}/> Logout</button>
        </div>
      </aside>

      {/* EDITOR (Unchanged) */}
      <main className="flex-1 flex flex-col bg-[#0a0a0a]">
        <header className="p-4 border-b border-white/5 flex justify-between items-center px-10">
          <button className="md:hidden text-white" onClick={() => setIsSidebarOpen(true)}><Menu size={20}/></button>
          <div className="ml-auto">
            {activeId && <button onClick={downloadPDF} className="flex items-center gap-2 px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-bold transition-all"><Download size={14}/> PDF</button>}
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeDoc ? (
            <motion.div key={activeId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col p-8 md:p-20 max-w-4xl mx-auto w-full overflow-y-auto">
              <input className="bg-transparent text-5xl md:text-7xl font-black text-white outline-none mb-10 tracking-tighter"
                value={activeDoc.title} onChange={(e) => socket.emit('rename_doc', { id: activeId, title: e.target.value })} />
              <textarea className="flex-1 bg-transparent text-xl leading-relaxed outline-none resize-none text-neutral-400 font-medium pb-20"
                value={activeDoc.content} 
                onChange={(e) => {
                  const val = e.target.value;
                  setDocs(prev => prev.map(d => String(d.id) === String(activeId) ? { ...d, content: val } : d));
                  syncContent(activeId, val); //
                }} 
              />
            </motion.div>
          ) : (
            <div className="flex-1 flex items-center justify-center opacity-5"><FileText size={120}/></div>
          )}
        </AnimatePresence>
      </main>

      {/* CHAT WINDOW (Unchanged) */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div initial={{ x: 300 }} animate={{ x: 0 }} exit={{ x: 300 }} className="w-80 bg-neutral-900 border-l border-white/5 flex flex-col shadow-2xl z-50 fixed right-0 top-0 h-full">
            <div className="p-4 border-b border-white/5 font-bold text-white flex justify-between items-center text-xs uppercase tracking-widest opacity-60">Team Chat <button onClick={() => setIsChatOpen(false)}><X size={18}/></button></div>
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
              <input className="flex-1 bg-neutral-800 p-2 rounded-lg text-sm outline-none border border-white/5 text-white" value={msgInput} 
                onChange={(e) => setMsgInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (sendChatMessage(user, msgInput), setMsgInput(""))} />
              <button onClick={() => (sendChatMessage(user, msgInput), setMsgInput(""))} className="p-2 bg-blue-600 rounded-lg text-white"><Send size={16}/></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;