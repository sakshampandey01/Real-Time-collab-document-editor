import uuid
from flask import Flask, request
from flask_socketio import SocketIO, emit
from flask_cors import CORS

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

socketio = SocketIO(app, cors_allowed_origins="*")

# 1. MAIN DOCUMENT IS NOW EDITABLE
documents = [
    {
        "id": "1", 
        "title": "Main Document", # Removed "(Read Only)"
        "content": "Welcome! You can now edit this text freely.", 
        "owner": "System"
    }
]
active_users = {} 
messages = []

@socketio.on('connect')
def handle_connect():
    print(f"Client connected: {request.sid}")

@socketio.on('login')
def handle_login(username):
    active_users[request.sid] = username
    emit('init_docs', documents)
    emit('init_chat', messages)
    unique_users = list(set(active_users.values()))
    emit('presence_update', unique_users, broadcast=True)

@socketio.on('disconnect')
def handle_disconnect():
    if request.sid in active_users:
        del active_users[request.sid]
        unique_users = list(set(active_users.values()))
        emit('presence_update', unique_users, broadcast=True)

@socketio.on('send_message')
def handle_message(data):
    msg = {"user": data['user'], "text": data['text']}
    messages.append(msg)
    emit('new_message', msg, broadcast=True)

@socketio.on('create_doc')
def handle_create(data):
    new_id = str(uuid.uuid4())
    new_doc = {
        "id": new_id, 
        "title": "Untitled Document", 
        "content": "", 
        "owner": data['user']
    }
    documents.append(new_doc)
    emit('docs_updated', documents, broadcast=True)

@socketio.on('delete_doc')
def handle_delete(doc_id):
    # We still prevent deleting the LAST document (ID 1) to keep the app stable
    if str(doc_id) == "1":
        return 
        
    global documents
    documents = [d for d in documents if str(d["id"]) != str(doc_id)]
    emit('docs_updated', documents, broadcast=True)

@socketio.on('rename_doc')
def handle_rename(data):
    for d in documents:
        if str(d["id"]) == str(data['id']):
            d["title"] = data['title']
    emit('docs_updated', documents, broadcast=True)

@socketio.on('edit_doc')
def handle_edit(data):
    for doc in documents:
        if str(doc['id']) == str(data['id']):
            doc['content'] = data['content']
            emit('sync_content', data, broadcast=True, include_self=False)

if __name__ == '__main__':
    socketio.run(app, port=5000, debug=True)