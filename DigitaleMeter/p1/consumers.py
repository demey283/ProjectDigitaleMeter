from channels.generic.websocket import AsyncWebsocketConsumer
import json

class P1Consumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.channel_layer.group_add("p1_groep", self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard("p1_groep", self.channel_name)

    async def p1_bericht(self, event):
        await self.send(text_data=json.dumps(event["data"]))