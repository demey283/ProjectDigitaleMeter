from channels.generic.websocket import AsyncWebsocketConsumer
import json
from django.utils import timezone

verbonden_apparaten = {}


class P1Consumer(AsyncWebsocketConsumer):

    async def connect(self):
        await self.channel_layer.group_add("p1_groep", self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard("p1_groep", self.channel_name)

        verbonden_apparaten.pop(self.channel_name, None)

    async def receive(self, text_data):
        data = json.loads(text_data)

        verbonden_apparaten[self.channel_name] = {
            "device": data.get("device"),
            "laatste_ping": timezone.now()
        }

    async def p1_bericht(self, event):
        await self.send(text_data=json.dumps(event["data"]))