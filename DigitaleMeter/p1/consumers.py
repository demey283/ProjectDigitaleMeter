from channels.generic.websocket import AsyncWebsocketConsumer
import json
from django.utils import timezone

# Globale dict om verbonden apparaten bij te houden
verbonden_apparaten = {}

class P1Consumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.channel_layer.group_add("p1_groep", self.channel_name)
        await self.accept()
        self.apparaat = "browser"

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard("p1_groep", self.channel_name)
        if self.channel_name in verbonden_apparaten:
            del verbonden_apparaten[self.channel_name]

    async def receive(self, text_data=None, bytes_data=None):
        if text_data:
            try:
                data = json.loads(text_data)

                device_id = data.get("id", self.channel_name)

                verbonden_apparaten[device_id] = {
                    "device": data.get("device"),
                    "laatste_ping": timezone.now()
                }

            except Exception as e:
                print("Error:", e)
                
    async def websocket_ping(self, message):
        # Pong terugsturen + tijdstip bijhouden
        if self.channel_name in verbonden_apparaten:
            verbonden_apparaten[self.channel_name]["laatste_ping"] = timezone.now().isoformat()
        await self.send(text_data=json.dumps({"type": "pong"}))

    async def p1_bericht(self, event):
        await self.send(text_data=json.dumps(event["data"]))