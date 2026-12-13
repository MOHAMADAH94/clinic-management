from io import BytesIO
from urllib.parse import quote

from django.conf import settings
from django.db.models import Q
from django.http import HttpResponse
from openpyxl import Workbook
from openpyxl.drawing.image import Image as XLImage
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
from PIL import Image as PILImage
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny

from .booking_window import save_window, status as booking_window_status
from .cleanup import cleanup_old_bookings
from .models import Clinic, Booking
from .serializers import ClinicSerializer, ClinicListSerializer, BookingSerializer


def _excel_id_photo(photo_field):
    """تصغير صورة الهوية لإدراجها داخل ملف الإكسل."""
    if not photo_field:
        return None, None
    try:
        photo_field.open('rb')
        pil = PILImage.open(photo_field)
        pil = pil.convert('RGB')
        pil.thumbnail((160, 160))
        buf = BytesIO()
        pil.save(buf, format='JPEG', quality=70)
        buf.seek(0)
        xl_img = XLImage(buf)
        xl_img.width = 96
        xl_img.height = 96
        return xl_img, buf
    except Exception:
        return None, None
    finally:
        try:
            photo_field.close()
        except Exception:
            pass


class MeView(APIView):
    """التحقق من صلاحية التوكن وإرجاع بيانات المستخدم"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'id':         request.user.id,
            'username':   request.user.username,
            'is_staff':   request.user.is_staff,
            'first_name': request.user.first_name,
            'last_name':  request.user.last_name,
        })


class BookingWindowView(APIView):
    """حالة نافذة الحجز اليومية بتوقيت سوريا — القراءة للجميع والتعديل للموظفين."""

    def get_permissions(self):
        if self.request.method == 'GET':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request):
        return Response(booking_window_status())

    def put(self, request):
        start = request.data.get('start')
        end = request.data.get('end')
        try:
            return Response(save_window(start, end))
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request):
        return self.put(request)


class ClinicViewSet(viewsets.ModelViewSet):
    queryset = Clinic.objects.all()

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'slots', 'stats'):
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == 'list':
            return ClinicListSerializer
        return ClinicSerializer

    def get_queryset(self):
        qs = Clinic.objects.all()
        search = self.request.query_params.get('search', '')
        active = self.request.query_params.get('active', '')
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(doctor__icontains=search))
        if active == 'true':
            qs = qs.filter(active=True)
        elif active == 'false':
            qs = qs.filter(active=False)
        return qs.order_by('name')

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def toggle_active(self, request, pk=None):
        clinic = self.get_object()
        clinic.active = not clinic.active
        clinic.save()
        return Response({
            'active':  clinic.active,
            'message': 'تم تفعيل العيادة' if clinic.active else 'تم تعطيل العيادة',
        })

    @action(detail=True, methods=['get'], permission_classes=[AllowAny])
    def slots(self, request, pk=None):
        clinic = self.get_object()
        return Response({
            'clinic_id':    clinic.id,
            'clinic_name':  clinic.name,
            'work_hours':   '08:30 – 15:30',
            'break_hours':  '12:00 – 13:30',
            'capacity':     clinic.capacity(),
            'duration':     clinic.duration,
            'free_slots':   clinic.free_slots_count(),
            'booked_slots': clinic.booked_slots_count(),
        })

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def stats(self, request):
        all_clinics = Clinic.objects.all()
        active = all_clinics.filter(active=True)
        return Response({
            'total_clinics':          all_clinics.count(),
            'active_clinics':         active.count(),
            'disabled_clinics':       all_clinics.filter(active=False).count(),
            'total_available_slots':  sum(c.free_slots_count() for c in active),
            'total_bookings':         Booking.objects.count(),
        })


class CleanupOldBookingsView(APIView):
    """
    نقطة HTTP لمهمة Cron على الاستضافة المشتركة.
    مثال: GET /api/maintenance/cleanup/?token=YOUR_CLEANUP_TOKEN
    """
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return self._run(request)

    def post(self, request):
        return self._run(request)

    def _run(self, request):
        expected = getattr(settings, 'CLEANUP_TOKEN', '') or ''
        provided = (
            request.query_params.get('token')
            or request.data.get('token')
            or request.headers.get('X-Cleanup-Token', '')
        )
        if not expected or provided != expected:
            return Response({'detail': 'غير مصرح'}, status=status.HTTP_403_FORBIDDEN)

        result = cleanup_old_bookings()
        return Response({'ok': True, **result})


class BookingViewSet(viewsets.ModelViewSet):
    queryset = Booking.objects.select_related('clinic').all()
    serializer_class = BookingSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.action in ('create', 'lookup'):
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Booking.objects.select_related('clinic').all()
        clinic_id = self.request.query_params.get('clinic', '')
        if clinic_id:
            qs = qs.filter(clinic_id=clinic_id)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        clinic = serializer.validated_data['clinic']
        if not clinic.active:
            return Response({'clinic': 'العيادة غير نشطة'}, status=status.HTTP_400_BAD_REQUEST)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get', 'post'], permission_classes=[AllowAny])
    def lookup(self, request):
        """استعلام عن الحجز برقم الهاتف — متاح للزوار."""
        raw = (
            request.query_params.get('phone')
            or request.data.get('phone')
            or ''
        )
        phone = ''.join(ch for ch in str(raw) if ch.isdigit())
        if len(phone) < 8:
            return Response(
                {'detail': 'أدخل رقم هاتف صالحاً'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # مطابقة الرقم كاملاً أو آخر 9 أرقام (مع/بدون مفتاح الدولة)
        tail = phone[-9:]
        bookings = (
            Booking.objects
            .select_related('clinic')
            .filter(Q(phone__icontains=tail) | Q(phone=phone))
            .order_by('queue_number', 'created_at')
        )
        if not bookings.exists():
            return Response(
                {'detail': 'لا يوجد حجز مرتبط بهذا الرقم', 'results': []},
                status=status.HTTP_404_NOT_FOUND,
            )

        results = [
            {
                'queue_number': b.queue_number,
                'patient_name': b.patient_name,
                'phone': b.phone,
                'clinic_name': b.clinic.name,
                'doctor': b.clinic.doctor,
                'day': b.clinic.day,
                'created_at': b.created_at,
            }
            for b in bookings
        ]
        return Response({'count': len(results), 'results': results})

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def export_excel(self, request):
        wb = Workbook()
        # remove default sheet; create one per clinic that has bookings (and empty clinics too for clarity)
        default = wb.active
        wb.remove(default)

        thin = Border(
            left=Side(style='thin', color='D0D5DD'),
            right=Side(style='thin', color='D0D5DD'),
            top=Side(style='thin', color='D0D5DD'),
            bottom=Side(style='thin', color='D0D5DD'),
        )
        header_fill = PatternFill('solid', fgColor='0B5E55')
        header_font = Font(bold=True, color='FFFFFF')
        center = Alignment(horizontal='center', vertical='center', wrap_text=True)

        headers = [
            'رقم الدور', 'الاسم الثلاثي', 'الرقم الوطني', 'اسم الأم',
            'تاريخ الولادة', 'مكان الولادة', 'الجنس', 'الحالة الاجتماعية',
            'رقم الهاتف', 'تاريخ التسجيل', 'صورة الهوية',
        ]
        photo_col = len(headers)
        excel_images = []

        clinics = Clinic.objects.prefetch_related('bookings').order_by('name')
        used_names = set()

        for clinic in clinics:
            bookings = list(clinic.bookings.all().order_by('queue_number', 'created_at'))
            # Skip clinics with no bookings to keep file focused
            if not bookings:
                continue

            sheet_name = ''.join(c for c in clinic.name if c not in r'\/?*[]:')[:31] or f'عيادة-{clinic.id}'
            base = sheet_name
            i = 1
            while sheet_name in used_names:
                suffix = f' ({i})'
                sheet_name = (base[: 31 - len(suffix)] + suffix)
                i += 1
            used_names.add(sheet_name)

            ws = wb.create_sheet(title=sheet_name)
            ws.sheet_view.rightToLeft = True
            ws.append([f'عيادة: {clinic.name} — الطبيب: {clinic.doctor} — اليوم: {clinic.day}'])
            ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=len(headers))
            ws['A1'].font = Font(bold=True, size=12, color='0B5E55')
            ws['A1'].alignment = Alignment(horizontal='right', vertical='center')

            ws.append(headers)
            for col, _ in enumerate(headers, 1):
                cell = ws.cell(row=2, column=col)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = center
                cell.border = thin

            for offset, b in enumerate(bookings):
                row_num = 3 + offset
                ws.append([
                    b.queue_number or '',
                    b.patient_name,
                    b.patient_id or '',
                    b.mother_name or '',
                    b.date_of_birth.isoformat() if b.date_of_birth else '',
                    b.place_of_birth or '',
                    b.gender or '',
                    b.marital_status or '',
                    b.phone or '',
                    b.created_at.strftime('%Y-%m-%d %H:%M') if b.created_at else '',
                    '',
                ])
                photo_cell = ws.cell(row=row_num, column=photo_col)
                xl_img, buf = _excel_id_photo(b.id_photo)
                if xl_img:
                    xl_img.anchor = photo_cell.coordinate
                    ws.add_image(xl_img)
                    excel_images.append((xl_img, buf))
                    ws.row_dimensions[row_num].height = 78
                else:
                    photo_cell.value = '—'

            for row in ws.iter_rows(min_row=3, max_row=ws.max_row, max_col=len(headers)):
                for cell in row:
                    cell.alignment = center
                    cell.border = thin

            widths = [12, 22, 16, 18, 14, 16, 10, 14, 14, 18, 16]
            for idx, width in enumerate(widths, 1):
                ws.column_dimensions[get_column_letter(idx)].width = width

        if not wb.sheetnames:
            ws = wb.create_sheet(title='لا توجد حجوزات')
            ws['A1'] = 'لا توجد حجوزات حالياً'

        buffer = BytesIO()
        wb.save(buffer)
        buffer.seek(0)

        filename = 'حجوزات_العيادات.xlsx'
        response = HttpResponse(
            buffer.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        )
        response['Content-Disposition'] = f"attachment; filename*=UTF-8''{quote(filename)}"
        return response
