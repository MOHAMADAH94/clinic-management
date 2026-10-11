@echo off
echo ========================================
echo   نظام العيادات الخارجية - تشغيل سريع
echo ========================================

echo.
echo [1/2] تشغيل Django Server...
start cmd /k "python manage.py runserver"

echo.
echo [2/2] تشغيل React...
cd ..\frontend@echo off
echo ========================================
echo   نظام العيادات الخارجية - تشغيل سريع
echo ========================================

echo.
echo [1/3] تثبيت مكتبات Django...
cd backend
pip install -r requirements.txt

echo.
echo [2/3] إعداد قاعدة البيانات...
python manage.py migrate
python manage.py loaddata clinics/fixtures/initial_data.json
python create_admin.py

echo.
echo [3/3] تشغيل Django Server...
start cmd /k "python manage.py runserver"

echo.
echo [4/4] تشغيل React...
cd ..\frontend
call npm install
start cmd /k "npm start"

echo.
echo ✅ تم التشغيل!
echo Django API: http://localhost:8000/api/
echo Admin Panel: http://localhost:8000/admin/  (admin / admin123)
echo React App:  http://localhost:3000
pause

start cmd /k "npm start"

echo.
echo ✅ تم التشغيل!
echo Django API: http://localhost:8000/api/
echo Admin Panel: http://localhost:8000/admin/  (admin / admin123)
echo React App:  http://localhost:3000
pause
