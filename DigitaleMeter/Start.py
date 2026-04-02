import os
import socket

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
    finally:
        s.close()
    print(ip)
    return ip

ip = get_local_ip()
os.system(f"cd DigitaleMeter/")
os.system(f"python manage.py runserver {ip}:8000")