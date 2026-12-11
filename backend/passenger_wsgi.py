import os
import sys

# مجلد مشروع Django (نفس مجلد هذا الملف)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

# تفعيل PyMySQL كبديل لـ mysqlclient على الاستضافة المشتركة
try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:
    pass

# تحميل .env إن وُجد (قبل إعدادات Django)
env_path = os.path.join(BASE_DIR, '.env')
if os.path.isfile(env_path):
    try:
        from dotenv import load_dotenv
        load_dotenv(env_path)
    except ImportError:
        pass

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_backend.settings')

from django.core.wsgi import get_wsgi_application
application = get_wsgi_application()
