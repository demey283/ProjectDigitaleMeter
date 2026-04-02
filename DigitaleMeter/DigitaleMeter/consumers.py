# consumers.py
from channels.generic.websocket import AsyncWebsocketConsumer
import json
import asyncio

class P1Consumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()
        self.send_task = None

        # start P1-reader "loop"
        self.send_task = asyncio.create_task(self.send_p1_data())

    async def disconnect(self, close_code):
        if self.send_task:
            self.send_task.cancel()

    async def send_p1_data(self):
        while True:
            # Hier lees je je P1-meter
            p1_data = {
                "verbruik": 123.45,
                "timestamp": "2026-04-02T14:50:00"
            }

            await self.send(text_data=json.dumps(p1_data))
            await asyncio.sleep(1)