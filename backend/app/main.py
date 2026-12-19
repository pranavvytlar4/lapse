from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api import dependencies_api
from .api import exceptions as exceptions_router
from .api import outcomes as outcomes_router
from .api import settings as settings_router
from .db.database import init_db
from .dependencies import sanitize_error_text


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="LAPSE API",
    description="Remember every decision. Prevent the next mistake.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_origin_regex=r"^https://.*\.vercel\.app$",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def safe_global_exception_handler(_: Request, exc: Exception) -> JSONResponse:
    safe_msg = sanitize_error_text(exc)
    return JSONResponse(
        status_code=500,
        content={"detail": {"code": "INTERNAL_ERROR", "message": safe_msg}},
    )


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(settings_router.router)
app.include_router(exceptions_router.router)
app.include_router(outcomes_router.router)
app.include_router(dependencies_api.router)
