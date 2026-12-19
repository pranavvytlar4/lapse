from __future__ import annotations

import re
from typing import Optional

from fastapi import Header, HTTPException, status

WORKSPACE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,128}$")


def sanitize_error_text(exc: Exception, secrets: tuple[Optional[str], ...] = ()) -> str:
    """Return a safe error message that never exposes internal tokens."""
    text = str(exc) or exc.__class__.__name__
    for secret in secrets:
        if secret and len(secret) >= 4:
            text = text.replace(secret, "[REDACTED]")
    text = re.sub(r"(Bearer\s+)[A-Za-z0-9._-]+", r"\1[REDACTED]", text, flags=re.IGNORECASE)
    return text[:400]


def require_workspace_id(
    x_workspace_id: Optional[str] = Header(default=None, alias="X-Workspace-Id"),
) -> str:
    if not x_workspace_id or not WORKSPACE_ID_PATTERN.match(x_workspace_id.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "MISSING_WORKSPACE_ID",
                "message": "Missing or invalid X-Workspace-Id header.",
            },
        )
    return x_workspace_id.strip()
