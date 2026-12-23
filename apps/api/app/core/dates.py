from datetime import date, datetime
from zoneinfo import ZoneInfo

# Every home is in India, so "today" is the day it is there, not on the server.
HOME_TIME_ZONE = ZoneInfo("Asia/Kolkata")


def now() -> datetime:
    return datetime.now(HOME_TIME_ZONE)


def today() -> date:
    return now().date()
