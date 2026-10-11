from rest_framework.routers import DefaultRouter
from .views import ClinicViewSet, BookingViewSet

router = DefaultRouter()
router.register('clinics', ClinicViewSet, basename='clinic')
router.register('bookings', BookingViewSet, basename='booking')

urlpatterns = router.urls
