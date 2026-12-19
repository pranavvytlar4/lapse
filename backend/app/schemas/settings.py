from __future__ import annotations

from pydantic import BaseModel


class SettingsTestResponse(BaseModel):
    workspace_id: str
    ready: bool
    local_engine_ok: bool
    local_engine_message: str
    local_memory_ok: bool
    local_memory_message: str
    exception_count: int
