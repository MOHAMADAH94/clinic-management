import os
import sys

# مسار مشروع Django على السيرفر — عدّله إن لزم
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE_DIR)

# تفعيل PyMySQL كبديل لـ mysqlclient
try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:
    pass

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_backend.settings')

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
