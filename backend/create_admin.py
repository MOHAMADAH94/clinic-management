# إنشاء حساب مدير للنظام
# الاستخدام: python create_admin.py
# أو مع متغيرات بيئة: ADMIN_USER / ADMIN_PASS / ADMIN_EMAIL

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'clinic_backend.settings')

try:
    import pymysql
    pymysql.install_as_MySQLdb()
except ImportError:
    pass

django.setup()

from django.contrib.auth import get_user_model

User = get_user_model()
username = os.environ.get('ADMIN_USER', 'admin')
password = os.environ.get('ADMIN_PASS', 'admin123')
email = os.environ.get('ADMIN_EMAIL', 'admin@clinic.local')

if not User.objects.filter(username=username).exists():
    User.objects.create_superuser(username, email, password)
    print(f'OK: Superuser created: {username} / {password}')
else:
    print(f'INFO: Admin already exists: {username}')
