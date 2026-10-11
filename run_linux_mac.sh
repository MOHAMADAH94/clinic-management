#!/bin/bash
echo "========================================"
echo "  نظام العيادات الخارجية - تشغيل سريع"
echo "========================================"

# Backend
echo ""
echo "[1/3] تثبيت مكتبات Django..."
cd backend
pip install -r requirements.txt

echo ""
echo "[2/3] إعداد قاعدة البيانات..."
python manage.py migrate
python manage.py loaddata clinics/fixtures/initial_data.json
python create_admin.py

echo ""
echo "[3/3] تشغيل Django Server في الخلفية..."
python manage.py runserver &
DJANGO_PID=$!

# Frontend
echo ""
echo "[4/4] تشغيل React..."
cd ../frontend
npm install
npm start &

echo ""
echo "✅ تم التشغيل!"
echo "Django API: http://localhost:8000/api/"
echo "Admin:      http://localhost:8000/admin/  (admin / admin123)"
echo "React App:  http://localhost:3000"
echo ""
echo "اضغط Ctrl+C لإيقاف السيرفرات"
wait
