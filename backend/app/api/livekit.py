import logging
from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from app.core.config import get_settings
from app.core.db import get_session
from app.core.security import get_current_user
from app.models import Interview, User

logger = logging.getLogger("api.livekit")
router = APIRouter(prefix="/api/livekit", tags=["livekit"])


@router.post("/token/{interview_id}")
async def create_room_token(
    interview_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> dict:
    interview = session.get(Interview, interview_id)
    if interview is None or interview.user_id != user.id:
        raise HTTPException(status_code=404, detail="Interview not found")

    settings = get_settings()
    room = interview.livekit_room or f"interview-{interview.id}"
    if not settings.livekit_api_key or not settings.livekit_api_secret:
        return {
            "url": settings.livekit_url,
            "token": None,
            "room": room,
            "configured": False,
            "message": "LiveKit is not configured. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET.",
        }

    # Explicitly dispatch agent to the room
    try:
        from livekit.api import LiveKitAPI, CreateAgentDispatchRequest
        http_url = settings.livekit_url.replace("wss://", "https://").replace("ws://", "http://")
        async with LiveKitAPI(http_url, settings.livekit_api_key, settings.livekit_api_secret) as api_client:
            req = CreateAgentDispatchRequest(
                room=room,
                agent_name=settings.livekit_agent_name,
            )
            await api_client.agent_dispatch.create_dispatch(req)
            logger.info("Explicitly dispatched agent %s to room %s", settings.livekit_agent_name, room)
    except Exception as e:
        logger.error("Failed to explicitly dispatch agent %s to room %s: %s", settings.livekit_agent_name, room, e)

    from livekit.api import AccessToken, VideoGrants

    token = (
        AccessToken(settings.livekit_api_key, settings.livekit_api_secret)
        .with_identity(str(user.id))
        .with_name(user.full_name)
        .with_grants(VideoGrants(room_join=True, room=room, can_publish=True, can_subscribe=True))
        .with_ttl(timedelta(hours=2))
        .to_jwt()
    )
    return {"url": settings.livekit_url, "token": token, "room": room, "configured": True}
