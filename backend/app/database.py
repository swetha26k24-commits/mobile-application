from functools import lru_cache
from fastapi import HTTPException, status
from supabase import Client, create_client
from .config import get_settings


@lru_cache
def _create_admin_client(url: str, key: str) -> Client:
    return create_client(url, key)


def get_supabase() -> Client:
    """Returns a configured Supabase client using the service role key (server-side only)."""
    settings = get_settings()
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase credentials are not configured in backend/.env",
        )
    key = settings.supabase_service_role_key.strip() or settings.supabase_anon_key.strip()
    return _create_admin_client(settings.supabase_url.strip(), key)
