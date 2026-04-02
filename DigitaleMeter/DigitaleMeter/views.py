from django.http import HttpResponse

import datetime

def current_datetime(request):
    now = datetime.datetime.now()
    html = '<html lang="en"><body>It is now %s.</body></html>' % now
    return HttpResponse(html)    

def get_P1(request):
    print("hier komt de p1 data")