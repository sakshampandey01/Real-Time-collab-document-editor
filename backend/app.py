from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from typing import List
import json

app = FastAPI()

# This tracks the current text so new users aren't looking at a blank page
document_state = ""

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        # Send the current state of the document to the new user immediately
        await websocket.send_text(json.dumps({
            "type": "update", 
            "content": document_state
        }))

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    global document_state
    await manager.connect(websocket)
    try:
        while True:
            # Receive instructions from the frontend
            data = await websocket.receive_text()
            message = json.loads(data)

            if message["type"] == "edit":
                document_state = message["content"]
                await manager.broadcast(json.dumps({
                    "type": "update", 
                    "content": document_state
                }))

            elif message["type"] == "delete":
                document_state = "" # Clear the memory
                await manager.broadcast(json.dumps({
                    "type": "clear", 
                    "content": ""
                }))
                
    except WebSocketDisconnect:
        manager.disconnect(websocket)