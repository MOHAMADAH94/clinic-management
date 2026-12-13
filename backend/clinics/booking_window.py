"""نافذة الحجز اليومية بتوقيت سوريا (آسيا/دمشق)."""
from datetime import datetime, time
from zoneinfo import ZoneInfo

from django.utils import timezone

SYRIA_TZ = ZoneInfo('Asia/Damascus')
DEFAULT_OPEN = time(18, 0)
DEFAULT_CLOSE = time(22, 0)


def now_syria():
    return timezone.now().astimezone(SYRIA_TZ)


def _settings():
    from .models import BookingWindowSettings
    return BookingWindowSettings.load()


def _parse(value, fallback):
    if isinstance(value, time):
        return value.replace(second=0, microsecond=0)
    if isinstance(value, datetime):
        return value.time().replace(second=0, microsecond=0)
    text = str(value or '').strip()
    for fmt in ('%H:%M', '%H:%M:%S'):
        try:
            return datetime.strptime(text, fmt).time()
        except ValueError:
            continue
    return fallback


def window_times():
    cfg = _settings()
    return cfg.open_time or DEFAULT_OPEN, cfg.close_time or DEFAULT_CLOSE


def format_ar(t):
    hour = t.hour
    minute = t.minute
    suffix = 'صباحاً' if hour < 12 else 'مساءً'
    hour12 = hour % 12 or 12
    return f'{hour12}:{minute:02d} {suffix}'


def is_within(start, end, current):
    if start == end:
        return False
    if start < end:
        return start <= current < end
    return current >= start or current < end


def is_open():
    start, end = window_times()
    return is_within(start, end, now_syria().time().replace(second=0, microsecond=0))


def closed_message_text(start=None, end=None):
    start = start or window_times()[0]
    end = end or window_times()[1]
    return (
        f'الحجز مغلق حالياً. يمكن التسجيل يومياً من الساعة {format_ar(start)} '
        f'حتى الساعة {format_ar(end)} بتوقيت سوريا. التسجيل ليوم العمل التالي.'
    )


def notice_text(start=None, end=None):
    start = start or window_times()[0]
    end = end or window_times()[1]
    return (
        f'يبدأ التسجيل الساعة {format_ar(start)} ويغلق الساعة {format_ar(end)} بتوقيت سوريا. '
        'الحجز ليوم العمل التالي. خارج هذا الوقت تبقى العيادات ظاهرة دون إمكانية التسجيل.'
    )


def status():
    start, end = window_times()
    open_now = is_within(start, end, now_syria().time().replace(second=0, microsecond=0))
    return {
        'open': open_now,
        'start': start.strftime('%H:%M'),
        'end': end.strftime('%H:%M'),
        'timezone': 'Asia/Damascus',
        'notice': notice_text(start, end),
        'closed_message': None if open_now else closed_message_text(start, end),
    }


def save_window(start_value, end_value):
    start = _parse(start_value, None)
    end = _parse(end_value, None)
    if start is None or end is None:
        raise ValueError('حدد وقت الفتح والإغلاق بصيغة ساعة:دقيقة')
    if start == end:
        raise ValueError('وقت الفتح يجب أن يختلف عن وقت الإغلاق')
    cfg = _settings()
    cfg.open_time = start
    cfg.close_time = end
    cfg.save()
    return status()
