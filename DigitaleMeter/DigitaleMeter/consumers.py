# consumers.py
from channels.generic.websocket import AsyncWebsocketConsumer
import json
import asyncio
import serial
import random
PORT = "COM2"
BAUDRATE = 115200

class P1Consumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()
        self.send_task = None
        for i in range(10):
            await self.send(text_data=json.dumps({"message": f"Verbonden met server{i}", "value": random.randint(0,10)}))
            await asyncio.sleep(0.5)

        self.send_task = asyncio.create_task(self.read_p1())

    async def disconnect(self, close_code):
        if self.send_task:
            self.send_task.cancel()

    async def read_p1(self):
            ser = serial.Serial(PORT, BAUDRATE, timeout=1)
            try:
                buffer = []
                while True:
                    line = ser.readline().decode('utf-8').strip()
                    if line:
                        buffer.append(line)

                        if line.startswith("!"):
                            full_frame = "\n".join(buffer)
                            await self.send(text_data=json.dumps({"p1_frame": full_frame}))
                            buffer = []

                    await asyncio.sleep(0.01)
            except asyncio.CancelledError:
                ser.close()