# management/commands/p1_reader.py
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from p1.models import P1Meting
import serial
import re
import time
import json


PORT = "/dev/ttyUSB0"
BAUDRATE = 115200
OPSLAAN_INTERVAL = 60


def parse_p1(p1_data):
    data = {}

    for line in p1_data.split("\n"):
        line = line.strip()

        match = re.match(r'([^()]+)\((.*?)\)', line)

        if match:
            key = match.group(1)
            value = match.group(2)

            data[key] = value

    return data


def clean_value(value):
    try:
        return float(value.split("*")[0])
    except:
        return value

def sla_meting_op(result):
    data = {k: v for k, v in result.items() if k != "timestamp"}
    P1Meting.objects.create(**data)

    grens = timezone.now() - timezone.timedelta(days=7)
    P1Meting.objects.filter(timestamp__lt=grens).delete()

def is_geldige_meting(result):
    waarden = [
        result.get("verbruik_dag", 0),
        result.get("verbruik_nacht", 0),
        result.get("injectie_dag", 0),
        result.get("injectie_nacht", 0),
        result.get("vermogen_actueel", 0),
        result.get("injectie_actueel", 0),
    ]
    return not all(v == 0 for v in waarden)


class Command(BaseCommand):
    help = "Leest continu de P1 meter"

    def handle(self, *args, **kwargs):
        channel_layer = get_channel_layer()
        laatste_opslag = 0

        self.stdout.write("P1 reader gestart...")

        ser = None

        try:
            ser = serial.Serial(PORT, BAUDRATE, timeout=1)

            buffer = []

            while True:
                line = ser.readline().decode("utf-8", errors="ignore").strip()

                if not line:
                    continue

                buffer.append(line)

                if line.startswith("!"):
                    full = "\n".join(buffer)
                    parsed = parse_p1(full)

                    result = {
                        "verbruik_dag": clean_value(parsed.get("1-0:1.8.1", "0")),
                        "verbruik_nacht": clean_value(parsed.get("1-0:1.8.2", "0")),
                        "injectie_dag": clean_value(parsed.get("1-0:2.8.1", "0")),
                        "injectie_nacht": clean_value(parsed.get("1-0:2.8.2", "0")),
                        "vermogen_actueel": clean_value(parsed.get("1-0:1.7.0", "0")),
                        "injectie_actueel": clean_value(parsed.get("1-0:2.7.0", "0")),
                        "spanning_l1": clean_value(parsed.get("1-0:32.7.0", "0")),
                        "spanning_l2": clean_value(parsed.get("1-0:52.7.0", "0")),
                        "spanning_l3": clean_value(parsed.get("1-0:72.7.0", "0")),
                        "stroom_l1": clean_value(parsed.get("1-0:31.7.0", "0")),
                        "stroom_l2": clean_value(parsed.get("1-0:51.7.0", "0")),
                        "stroom_l3": clean_value(parsed.get("1-0:71.7.0", "0")),
                        "gas_verbruik": clean_value(parsed.get("1-0:24.2.3", "0")),
                        "vermogen_l1": clean_value(parsed.get("1-0:21.7.0", "0")),
                        "vermogen_l2": clean_value(parsed.get("1-0:41.7.0", "0")),
                        "vermogen_l3": clean_value(parsed.get("1-0:61.7.0", "0")),
                        "injectie_l1": clean_value(parsed.get("1-0:22.7.0", "0")),
                        "injectie_l2": clean_value(parsed.get("1-0:42.7.0", "0")),
                        "injectie_l3": clean_value(parsed.get("1-0:62.7.0", "0")),
                        "timestamp": timezone.now().isoformat(),  # ← dit was het probleem
                    }

                    async_to_sync(channel_layer.group_send)(
                        "p1_groep",
                        {"type": "p1_bericht", "data": result}
                    )

                    nu = time.time()

                    if nu - laatste_opslag >= OPSLAAN_INTERVAL:
                        if is_geldige_meting(result):
                            sla_meting_op(result)
                            laatste_opslag = nu
                            self.stdout.write("Meting opgeslagen")
                        else:
                            self.stdout.write("Ongeldige meting")

                    buffer = []

        except KeyboardInterrupt:
            self.stdout.write("Gestopt")

        finally:
            if ser:
                ser.close()