from flask import Flask, request
from flask_socketio import SocketIO, emit
from flask_cors import CORS

app = Flask(__name__)
# FIX 1: Allow all origins strictly to prevent blocking
CORS(app, resources={r"/*": {"origins": "*"}})
socketio = SocketIO(app, cors_allowed_origins="*")

# In-memory Storage
documents = [{"id": "1", "title": "Main Project", "content": "Welcome back to plain text!", "owner": "System"}]
active_users = {} 
messages = []

@socketio.on('connect')
def handle_connect():
    print(f"Client connected: {request.sid}")
    # We do NOT send data here anymore. We wait for login.

# --- AUTH & INITIALIZATION ---
@socketio.on('login')
def handle_login(username):
    active_users[request.sid] = username
    
    # FIX 2: Send History & Docs ONLY after user logs in
    emit('init_docs', documents)
    emit('init_chat', messages)
    
    # Broadcast unique users
    unique_users = list(set(active_users.values()))
    emit('presence_update', unique_users, broadcast=True)

@socketio.on('disconnect')
def handle_disconnect():
    if request.sid in active_users:
        del active_users[request.sid]
        unique_users = list(set(active_users.values()))
        emit('presence_update', unique_users, broadcast=True)

# --- CHAT ---
@socketio.on('send_message')
def handle_message(data):
    msg = {"user": data['user'], "text": data['text']}
    messages.append(msg)
    emit('new_message', msg, broadcast=True)

# --- CRUD ---
@socketio.on('create_doc')
def handle_create(data):
    new_doc = {"id": str(len(documents) + 1), "title": data['title'], "content": "", "owner": data['user']}
    documents.append(new_doc)
    emit('docs_updated', documents, broadcast=True)

@socketio.on('delete_doc')
def handle_delete(doc_id):
    global documents
    documents = [d for d in documents if d["id"] != doc_id]
    emit('docs_updated', documents, broadcast=True)

@socketio.on('rename_doc')
def handle_rename(data):
    for d in documents:
        if d["id"] == data['id']:
            d["title"] = data['title']
    emit('docs_updated', documents, broadcast=True)

# --- REAL-TIME SYNC ---
@socketio.on('edit_doc')
def handle_edit(data):
    for doc in documents:
        # FIX 3: Ensure strict string comparison for IDs
        if str(doc['id']) == str(data['id']):
            doc['content'] = data['content']
            # Broadcast to everyone including sender (simpler for consistency) or excluding self
            emit('sync_content', data, broadcast=True, include_self=False)

if __name__ == '__main__':
    socketio.run(app, port=5000, debug=True)