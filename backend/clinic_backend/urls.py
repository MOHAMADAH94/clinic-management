from django.conf import settings
from django.contrib import admin
from django.urls import path, include, re_path
from django.views.static import serve
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from clinics.views import MeView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('clinics.urls')),
    # JWT auth endpoints
    path('api/auth/login/',   TokenObtainPairView.as_view(), name='token_obtain'),
    path('api/auth/refresh/', TokenRefreshView.as_view(),    name='token_refresh'),
    path('api/auth/me/',      MeView.as_view(),              name='me'),
    # صور الهوية على الاستضافة المشتركة (تعمل حتى مع DEBUG=False)
    re_path(
        r'^media/(?P<path>.*)$',
        serve,
        {'document_root': settings.MEDIA_ROOT},
    ),
]
