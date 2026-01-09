from flask import Flask, request
from flask_socketio import SocketIO, emit
from flask_cors import CORS

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# In-memory "Database"
documents = [{"id": "1", "title": "Team Workspace", "content": "Collaborate here!", "owner": "System"}]
active_users = {} # { socket_id: username }
messages = []    # List of { user, text, time }

@socketio.on('connect')
def handle_connect():
    emit('init_docs', documents)
    emit('init_chat', messages)

# --- AUTH & PRESENCE ---
@socketio.on('login')
def handle_login(username):
    active_users[request.sid] = username
    emit('presence_update', list(active_users.values()), broadcast=True)

@socketio.on('disconnect')
def handle_disconnect():
    if request.sid in active_users:
        del active_users[request.sid]
        emit('presence_update', list(active_users.values()), broadcast=True)

# --- GLOBAL CHAT ---
@socketio.on('send_message')
def handle_message(data):
    msg = {"user": data['user'], "text": data['text']}
    messages.append(msg)
    emit('new_message', msg, broadcast=True)

# --- CRUD & SYNC ---
@socketio.on('create_doc')
def handle_create(data):
    new_doc = {"id": str(len(documents) + 1), "title": data['title'], "content": "", "owner": data['user']}
    documents.append(new_doc)
    emit('docs_updated', documents, broadcast=True)

@socketio.on('edit_doc')
def handle_edit(data):
    for doc in documents:
        if doc['id'] == data['id']:
            doc['content'] = data['content']
            emit('sync_content', data, broadcast=True, include_self=False)

@socketio.on('rename_doc')
def handle_rename(data):
    for doc in documents:
        if doc['id'] == data['id']:
            doc['title'] = data['title']
    emit('docs_updated', documents, broadcast=True)

if __name__ == '__main__':
    socketio.run(app, port=5000, debug=True)