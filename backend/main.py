from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parent / ".env")
except ImportError:
    pass

from routers.auth import router as auth_router
from routers.demo import router as demo_router
from routers.gemba import router as gemba_router
from routers.sample import router as sample_router

app = FastAPI(title="Biz-API-Demo Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(demo_router)
app.include_router(gemba_router)
app.include_router(sample_router)


@app.get("/health")
def health():
    return {"status": "ok"}
