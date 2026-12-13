from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import BookingViewSet, BookingWindowView, CleanupOldBookingsView, ClinicViewSet

router = DefaultRouter()
router.register('clinics', ClinicViewSet, basename='clinic')
router.register('bookings', BookingViewSet, basename='booking')

urlpatterns = [
    path('maintenance/cleanup/', CleanupOldBookingsView.as_view(), name='cleanup-old-bookings'),
    path('booking-window/', BookingWindowView.as_view(), name='booking-window'),
] + router.urls
