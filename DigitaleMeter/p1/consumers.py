# consumers.py
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone
from asgiref.sync import sync_to_async
import json
import asyncio
import serial
import re
from .models import P1Meting

PORT = "/dev/ttyUSB0"
BAUDRATE = 115200
OPSLAAN_INTERVAL = 60  # elke 60 seconden opslaan


def parse_p1(p1_data):
    data = {}
    lines = p1_data.split("\n")
    for line in lines:
        match = re.match(r'([\d\-:\.]+)\((.*?)\)', line)
        if match:
            data[match.group(1)] = match.group(2)
    return data


def clean_value(value):
    try:
        return float(value.split("*")[0])
    except:
        return value


@sync_to_async
def sla_meting_op(result):
    P1Meting.objects.create(**{
        k: v for k, v in result.items()
        if k not in ("timestamp", "meter_id_elektriciteit", "meter_id_gas", "schakelaar_status", "vermogenslimiet")
    })

    # Oude metingen verwijderen (ouder dan 7 dagen)
    grens = timezone.now() - timezone.timedelta(days=7)
    P1Meting.objects.filter(timestamp__lt=grens).delete()


class P1Consumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()
        await self.send(text_data=json.dumps({"message": "Verbonden met P1 server"}))
        self.send_task = asyncio.create_task(self.read_p1())
        self.laatste_opslag = 0

    async def disconnect(self, close_code):
        if hasattr(self, "send_task"):
            self.send_task.cancel()

    async def read_p1(self):
        ser = None
        try:
            ser = serial.Serial(PORT, BAUDRATE, timeout=1)
            buffer = []

            while True:
                line = ser.readline().decode('utf-8', errors='ignore').strip()

                if line:
                    buffer.append(line)

                    if line.startswith("!"):
                        full_frame = "\n".join(buffer)
                        parsed = parse_p1(full_frame)

                        result = {
                            "timestamp":               parsed.get("0-0:1.0.0"),
                            "verbruik_dag":            clean_value(parsed.get("1-0:1.8.1", "0")),
                            "verbruik_nacht":          clean_value(parsed.get("1-0:1.8.2", "0")),
                            "injectie_dag":            clean_value(parsed.get("1-0:2.8.1", "0")),
                            "injectie_nacht":          clean_value(parsed.get("1-0:2.8.2", "0")),
                            "vermogen_actueel":        clean_value(parsed.get("1-0:1.7.0", "0")),
                            "injectie_actueel":        clean_value(parsed.get("1-0:2.7.0", "0")),
                            "spanning_l1":             clean_value(parsed.get("1-0:32.7.0", "0")),
                            "spanning_l2":             clean_value(parsed.get("1-0:52.7.0", "0")),
                            "spanning_l3":             clean_value(parsed.get("1-0:72.7.0", "0")),
                            "stroom_l1":               clean_value(parsed.get("1-0:31.7.0", "0")),
                            "stroom_l2":               clean_value(parsed.get("1-0:51.7.0", "0")),
                            "stroom_l3":               clean_value(parsed.get("1-0:71.7.0", "0")),
                            "vermogen_l1":             clean_value(parsed.get("1-0:21.7.0", "0")),
                            "vermogen_l2":             clean_value(parsed.get("1-0:41.7.0", "0")),
                            "vermogen_l3":             clean_value(parsed.get("1-0:61.7.0", "0")),
                            "injectie_l1":             clean_value(parsed.get("1-0:22.7.0", "0")),
                            "injectie_l2":             clean_value(parsed.get("1-0:42.7.0", "0")),
                            "injectie_l3":             clean_value(parsed.get("1-0:62.7.0", "0")),
                            "tariefcode":              parsed.get("0-0:96.14.0"),
                            "gas_verbruik":            clean_value(parsed.get("1-0:24.2.3", "0")),
                            "meter_id_elektriciteit":  parsed.get("0-0:96.1.1"),
                            "meter_id_gas":            parsed.get("0-1:96.1.1"),
                            "schakelaar_status":       parsed.get("0-0:96.3.10"),
                            "vermogenslimiet":         clean_value(parsed.get("0-0:17.0.0", "0")),
                        }

                        # Versturen naar frontend
                        await self.send(text_data=json.dumps(result))

                        # Opslaan in database elke 60 seconden
                        nu = asyncio.get_event_loop().time()
                        if nu - self.laatste_opslag >= OPSLAAN_INTERVAL:
                            await sla_meting_op(result)
                            self.laatste_opslag = nu

                        buffer = []

                await asyncio.sleep(0.01)

        except asyncio.CancelledError:
            pass
        except Exception as e:
            await self.send(text_data=json.dumps({"error": str(e)}))
        finally:
            if ser and ser.is_open:
                ser.close()