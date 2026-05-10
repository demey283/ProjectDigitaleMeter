from django.urls import path
from p1.consumers import P1Consumer

websocket_urlpatterns = [
    path("ws/p1/", P1Consumer.as_asgi()),
]