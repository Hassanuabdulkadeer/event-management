from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, UploadFile, File, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from passlib.context import CryptContext
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from pathlib import Path
from dotenv import load_dotenv
import os
import uuid
import jwt
import qrcode
import io
import base64
import logging

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# FastAPI app
app = FastAPI(title="Internal Event Management System")
api_router = APIRouter(prefix="/api")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class UserRole(str):
    ADMIN = "admin"
    STAFF = "staff" 
    PARTICIPANT = "participant"

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str = UserRole.PARTICIPANT
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str = UserRole.PARTICIPANT

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Event(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    date: datetime
    venue: str
    capacity: int
    host_id: str
    host_name: str
    image_url: Optional[str] = None
    qr_code: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EventCreate(BaseModel):
    title: str
    description: str
    date: datetime
    venue: str
    capacity: int

class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime] = None
    venue: Optional[str] = None
    capacity: Optional[int] = None

class Participant(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_id: str
    user_id: str
    user_name: str
    user_email: str
    status: str = "registered"  # registered, attended, cancelled
    registered_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    checked_in_at: Optional[datetime] = None

class ParticipantCreate(BaseModel):
    event_id: str
    user_email: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def get_staff_or_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role not in [UserRole.ADMIN, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Staff or Admin access required")
    return current_user

def generate_qr_code(event_id: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(f"event_checkin:{event_id}")
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    
    img_str = base64.b64encode(buffer.getvalue()).decode()
    return f"data:image/png;base64,{img_str}"

# Auth endpoints
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(login_data: UserLogin):
    user = await db.users.find_one({"email": login_data.email})
    if not user or not verify_password(login_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    if not user["is_active"]:
        raise HTTPException(status_code=400, detail="Inactive user")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    
    user_obj = User(**user)
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# Event endpoints
@api_router.post("/events", response_model=Event)
async def create_event(
    event_data: EventCreate,
    current_user: User = Depends(get_staff_or_admin_user)
):
    event = Event(
        **event_data.dict(),
        host_id=current_user.id,
        host_name=current_user.name,
        qr_code=generate_qr_code(str(uuid.uuid4()))
    )
    
    await db.events.insert_one(event.dict())
    return event

@api_router.get("/events", response_model=List[Event])
async def get_events(current_user: User = Depends(get_current_user)):
    events = await db.events.find({"is_active": True}).to_list(length=None)
    return [Event(**event) for event in events]

@api_router.get("/events/{event_id}", response_model=Event)
async def get_event(event_id: str, current_user: User = Depends(get_current_user)):
    event = await db.events.find_one({"id": event_id, "is_active": True})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return Event(**event)

@api_router.put("/events/{event_id}", response_model=Event)
async def update_event(
    event_id: str,
    event_update: EventUpdate,
    current_user: User = Depends(get_staff_or_admin_user)
):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check if user can edit this event (host or admin)
    if current_user.role != UserRole.ADMIN and event["host_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this event")
    
    update_data = {k: v for k, v in event_update.dict().items() if v is not None}
    if update_data:
        await db.events.update_one({"id": event_id}, {"$set": update_data})
    
    updated_event = await db.events.find_one({"id": event_id})
    return Event(**updated_event)

@api_router.delete("/events/{event_id}")
async def delete_event(
    event_id: str,
    current_user: User = Depends(get_staff_or_admin_user)
):
    event = await db.events.find_one({"id": event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check if user can delete this event (host or admin)
    if current_user.role != UserRole.ADMIN and event["host_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this event")
    
    await db.events.update_one({"id": event_id}, {"$set": {"is_active": False}})
    return {"message": "Event deleted successfully"}

# Participant endpoints
@api_router.post("/participants", response_model=Participant)
async def register_participant(
    participant_data: ParticipantCreate,
    current_user: User = Depends(get_current_user)
):
    # Check if event exists
    event = await db.events.find_one({"id": participant_data.event_id, "is_active": True})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check if user exists
    user = await db.users.find_one({"email": participant_data.user_email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Check if already registered
    existing = await db.participants.find_one({
        "event_id": participant_data.event_id,
        "user_id": user["id"]
    })
    if existing:
        raise HTTPException(status_code=400, detail="User already registered for this event")
    
    # Check capacity
    participant_count = await db.participants.count_documents({
        "event_id": participant_data.event_id,
        "status": {"$ne": "cancelled"}
    })
    if participant_count >= event["capacity"]:
        raise HTTPException(status_code=400, detail="Event is at full capacity")
    
    participant = Participant(
        event_id=participant_data.event_id,
        user_id=user["id"],
        user_name=user["name"],
        user_email=user["email"]
    )
    
    await db.participants.insert_one(participant.dict())
    return participant

@api_router.get("/events/{event_id}/participants", response_model=List[Participant])
async def get_event_participants(
    event_id: str,
    current_user: User = Depends(get_staff_or_admin_user)
):
    participants = await db.participants.find({"event_id": event_id}).to_list(length=None)
    return [Participant(**p) for p in participants]

@api_router.post("/events/{event_id}/checkin/{user_id}")
async def checkin_participant(
    event_id: str,
    user_id: str,
    current_user: User = Depends(get_staff_or_admin_user)
):
    participant = await db.participants.find_one({
        "event_id": event_id,
        "user_id": user_id
    })
    if not participant:
        raise HTTPException(status_code=404, detail="Participant not found")
    
    await db.participants.update_one(
        {"event_id": event_id, "user_id": user_id},
        {
            "$set": {
                "status": "attended",
                "checked_in_at": datetime.now(timezone.utc)
            }
        }
    )
    
    return {"message": "Participant checked in successfully"}

# Dashboard endpoints
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_staff_or_admin_user)):
    # Total events
    total_events = await db.events.count_documents({"is_active": True})
    
    # Upcoming events
    upcoming_events = await db.events.count_documents({
        "is_active": True,
        "date": {"$gte": datetime.now(timezone.utc)}
    })
    
    # Total participants
    total_participants = await db.participants.count_documents({})
    
    # Total users
    total_users = await db.users.count_documents({"is_active": True})
    
    return {
        "total_events": total_events,
        "upcoming_events": upcoming_events,
        "total_participants": total_participants,
        "total_users": total_users
    }

# Include router
app.include_router(api_router)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()