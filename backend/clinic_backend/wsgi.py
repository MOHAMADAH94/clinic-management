"""
WSGI config for clinic_backend project.
"""

import os

# تفعيل PyMySQL كبديل لـ mysqlclient على الاستضافات المشتركة
try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:
    pass

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_backend.settings')

application = get_wsgi_application()
