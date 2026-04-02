from django.urls import path

from . import consumers
websocket_urlpatterns = [
    path("ws/p1/", consumers.P1Consumer.as_asgi())
]