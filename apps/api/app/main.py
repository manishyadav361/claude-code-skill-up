from fastapi import FastAPI
from scalar_fastapi import add_scalar_reference

from app.core.config import get_settings
from app.core.errors import install_error_handlers
from app.modules.bookings.host_router import router as reservations_router
from app.modules.bookings.router import router as bookings_router
from app.modules.hosting.router import public_router as photos_router
from app.modules.hosting.router import router as hosting_router
from app.modules.listings.router import router as listings_router
from app.modules.system.router import router as system_router
from app.modules.users.router import router as users_router


def create_app() -> FastAPI:
    app = FastAPI(
        title=f"{get_settings().app_name} API",
        version="0.1.0",
        docs_url="/docs",
        redoc_url=None,
    )
    install_error_handlers(app)
    app.include_router(system_router)
    app.include_router(users_router, prefix="/v1")
    app.include_router(listings_router, prefix="/v1")
    app.include_router(bookings_router, prefix="/v1")
    app.include_router(reservations_router, prefix="/v1")
    app.include_router(hosting_router, prefix="/v1")
    app.include_router(photos_router, prefix="/v1")
    add_scalar_reference(app, route="/reference", include_in_schema=False)
    return app


app = create_app()
