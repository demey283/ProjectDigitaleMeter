from django.http import JsonResponse
from django.utils import timezone
from datetime import timedelta
from .models import P1Meting
from .consumers import verbonden_apparaten
import subprocess

def geschiedenis(request):
    periode = request.GET.get("periode", "dag")
    nu = timezone.now()

    if periode == "dag":
        van = nu - timedelta(hours=24)
    elif periode == "week":
        van = nu - timedelta(days=7)
    elif periode == "maand":
        van = nu - timedelta(days=30)
    elif periode == "jaar":
        van = nu - timedelta(days=365)
    else:
        return JsonResponse({"error": "Ongeldige periode"}, status=400)

    metingen = P1Meting.objects.filter(timestamp__gte=van).order_by("timestamp").values(
        "timestamp",
        "verbruik_dag", "verbruik_nacht",
        "injectie_dag", "injectie_nacht",
        "vermogen_actueel", "injectie_actueel",
    )

    return JsonResponse(list(metingen), safe=False)

def pi_status(request):
    try:
        temp_raw = subprocess.check_output(["vcgencmd", "measure_temp"]).decode()
        temp = float(temp_raw.replace("temp=", "").replace("'C\n", ""))
    except:
        temp = None

    return JsonResponse({
        "online": True,
        "temperatuur": temp,
        "timestamp": timezone.now().isoformat(),
    })

def apparaten_status(request):
    nu = timezone.now()
    esp32_online = False

    for apparaat in verbonden_apparaten.values():
        if apparaat.get("device") == "esp32":
            laatste = apparaat.get("laatste_ping")

            if laatste and (nu - laatste).total_seconds() < 60:
                esp32_online = True

    return JsonResponse({
        "esp32_online": esp32_online,
    })