from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Response, Cookie, Form, Header
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import httpx
from twilio.rest import Client as TwilioClient
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT configuration
JWT_SECRET = os.getenv("JWT_SECRET", "your-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7

# Twilio configuration
TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
TWILIO_WHATSAPP_FROM = os.getenv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886")

twilio_client = None
if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN:
    twilio_client = TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)

# File storage
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ===== MODELS =====

class User(BaseModel):
    user_id: str
    email: EmailStr
    name: str
    role: str  # "admin" or "client"
    status: str = "active"  # "active" or "inactive"
    picture: Optional[str] = None
    created_at: datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "client"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ClientProfile(BaseModel):
    user_id: str
    pharmacy_name: str
    address: str
    whatsapp: str
    description: str
    logo_url: Optional[str] = None
    completed_onboarding: bool = True
    created_at: datetime

class ClientProfileCreate(BaseModel):
    pharmacy_name: str
    address: str
    whatsapp: str
    description: str

class Project(BaseModel):
    project_id: str
    client_id: str
    title: str
    start_date: datetime
    created_at: datetime

class ProjectCreate(BaseModel):
    client_id: str
    title: str
    start_date: Optional[datetime] = None

class Phase(BaseModel):
    phase_id: str
    project_id: str
    order: int
    name: str
    description: str
    estimated_days: int
    status: str  # "pending", "in_progress", "completed"
    created_at: datetime

class PhaseCreate(BaseModel):
    name: str
    description: str
    estimated_days: int
    status: str = "pending"

class PhaseUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    estimated_days: Optional[int] = None
    status: Optional[str] = None
    order: Optional[int] = None

# ===== NEW STRUCTURE: SECTOR > PROCESS > STEP =====

# Setores fixos
SECTOR_TYPES = ["obra", "movelaria", "visual", "marketing"]

class ProjectStep(BaseModel):
    step_id: str
    process_id: str
    order: int
    name: str
    description: str
    estimated_days: int
    status: str = "pending"  # "pending", "in_progress", "completed"

class ProjectProcess(BaseModel):
    process_id: str
    sector_id: str
    order: int
    name: str
    description: str
    steps: List[ProjectStep] = []

class ProjectSector(BaseModel):
    sector_id: str
    project_id: str
    sector_type: str  # "obra", "movelaria", "visual", "marketing"
    name: str
    order: int
    processes: List[ProjectProcess] = []

class StepCreate(BaseModel):
    name: str
    description: str
    estimated_days: int
    status: str = "pending"

class StepUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    estimated_days: Optional[int] = None
    status: Optional[str] = None
    order: Optional[int] = None

class ProcessCreate(BaseModel):
    name: str
    description: str
    steps: List[StepCreate] = []

class ProcessUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    order: Optional[int] = None

class SectorUpdate(BaseModel):
    processes: Optional[List[dict]] = None

class FileDocument(BaseModel):
    file_id: str
    project_id: str
    filename: str
    file_path: str
    file_size: int
    uploaded_at: datetime

class Ticket(BaseModel):
    ticket_id: str
    client_id: str
    ticket_type: str  # "duvida", "reclamacao", "elogio"
    priority: str  # "urgente", "nao_urgente"
    subject: str
    description: str
    attachment_url: Optional[str] = None
    status: str = "aberto"  # "aberto", "em_atendimento", "fechado"
    messages: List[dict] = []  # Array de mensagens
    created_at: datetime
    updated_at: datetime

class TicketMessage(BaseModel):
    message: str
    sender_role: str  # "admin" or "client"
    sender_name: str

class TicketCreate(BaseModel):
    ticket_type: str
    priority: str
    subject: str
    description: str

class TicketResponse(BaseModel):
    admin_response: str
    status: Optional[str] = "fechado"

class Notification(BaseModel):
    notification_id: str
    user_id: str
    title: str
    message: str
    read: bool = False
    created_at: datetime

class UserSession(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

# ===== HELPER FUNCTIONS =====

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_jwt_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRATION_DAYS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_jwt_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("user_id")
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

async def get_current_user(
    authorization: Optional[str] = Header(None),
    session_token: Optional[str] = Cookie(None)
) -> User:
    token = None
    
    # Try session_token from cookie first
    if session_token:
        session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session_doc:
            expires_at = session_doc["expires_at"]
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            
            if expires_at > datetime.now(timezone.utc):
                user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
                if user_doc:
                    return User(**user_doc)
    
    # Fallback to Authorization header
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "")
        user_id = decode_jwt_token(token)
        if user_id:
            user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
            if user_doc:
                return User(**user_doc)
    
    raise HTTPException(status_code=401, detail="Not authenticated")

async def send_whatsapp_notification(phone_number: str, message: str):
    if not twilio_client:
        logging.warning("Twilio not configured, skipping WhatsApp notification")
        return
    
    try:
        # Ensure phone number has whatsapp: prefix
        if not phone_number.startswith("whatsapp:"):
            phone_number = f"whatsapp:{phone_number}"
        
        message = twilio_client.messages.create(
            body=message,
            from_=TWILIO_WHATSAPP_FROM,
            to=phone_number
        )
        logging.info(f"WhatsApp notification sent: {message.sid}")
    except Exception as e:
        logging.error(f"Failed to send WhatsApp: {str(e)}")

async def create_notification(user_id: str, title: str, message: str):
    notification = Notification(
        notification_id=f"notif_{uuid.uuid4().hex[:12]}",
        user_id=user_id,
        title=title,
        message=message,
        created_at=datetime.now(timezone.utc)
    )
    await db.notifications.insert_one(notification.model_dump())

# ===== AUTH ROUTES =====

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        user_id=f"user_{uuid.uuid4().hex[:12]}",
        email=user_data.email,
        name=user_data.name,
        role=user_data.role,
        status="active",
        created_at=datetime.now(timezone.utc)
    )
    
    user_doc = user.model_dump()
    user_doc["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_doc)
    
    token = create_jwt_token(user.user_id)
    return {"user": user, "token": token}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_doc.pop("password_hash", None)
    user_doc.pop("_id", None)
    user = User(**user_doc)
    
    token = create_jwt_token(user.user_id)
    return {"user": user, "token": token}

@api_router.post("/auth/session")
async def create_session(session_id: str, response: Response):
    """Exchange session_id from Emergent Auth for user data"""
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id},
                timeout=10.0
            )
            resp.raise_for_status()
            data = resp.json()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to exchange session: {str(e)}")
    
    # Check if user exists, otherwise create
    user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    
    if not user_doc:
        user = User(
            user_id=f"user_{uuid.uuid4().hex[:12]}",
            email=data["email"],
            name=data["name"],
            role="client",  # Default to client for OAuth
            status="active",
            picture=data.get("picture"),
            created_at=datetime.now(timezone.utc)
        )
        await db.users.insert_one(user.model_dump())
    else:
        user = User(**user_doc)
        # Update picture if changed
        if data.get("picture") != user.picture:
            await db.users.update_one(
                {"user_id": user.user_id},
                {"$set": {"picture": data.get("picture")}}
            )
    
    # Create session
    session = UserSession(
        user_id=user.user_id,
        session_token=data["session_token"],
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
        created_at=datetime.now(timezone.utc)
    )
    await db.user_sessions.insert_one(session.model_dump())
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=data["session_token"],
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    return {"user": user}

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out"}

# ===== CLIENT PROFILE ROUTES =====

@api_router.post("/client-profile")
async def create_client_profile(
    profile_data: ClientProfileCreate,
    user: User = Depends(get_current_user)
):
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can create profiles")
    
    # Check if profile already exists
    existing = await db.client_profiles.find_one({"user_id": user.user_id})
    if existing:
        raise HTTPException(status_code=400, detail="Profile already exists")
    
    profile = ClientProfile(
        user_id=user.user_id,
        pharmacy_name=profile_data.pharmacy_name,
        address=profile_data.address,
        whatsapp=profile_data.whatsapp,
        description=profile_data.description,
        completed_onboarding=True,
        created_at=datetime.now(timezone.utc)
    )
    
    await db.client_profiles.insert_one(profile.model_dump())
    return profile

@api_router.get("/client-profile/me")
async def get_my_profile(user: User = Depends(get_current_user)):
    profile = await db.client_profiles.find_one({"user_id": user.user_id}, {"_id": 0})
    if not profile:
        return None
    return ClientProfile(**profile)

@api_router.post("/client-profile/logo")
async def upload_logo(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user)
):
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can upload logos")
    
    # Save file
    file_ext = Path(file.filename).suffix
    filename = f"logo_{user.user_id}{file_ext}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Update profile
    await db.client_profiles.update_one(
        {"user_id": user.user_id},
        {"$set": {"logo_url": f"/api/files/download/{filename}"}}
    )
    
    return {"logo_url": f"/api/files/download/{filename}"}

# Client self-update profile
class ClientSelfProfileUpdate(BaseModel):
    pharmacy_name: Optional[str] = None
    address: Optional[str] = None
    whatsapp: Optional[str] = None
    description: Optional[str] = None
    name: Optional[str] = None  # User name

@api_router.put("/client-profile/me")
async def update_my_profile(
    update_data: ClientSelfProfileUpdate,
    user: User = Depends(get_current_user)
):
    """Client updates their own profile"""
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can update their profile")
    
    # Update user name if provided
    if update_data.name:
        await db.users.update_one(
            {"user_id": user.user_id},
            {"$set": {"name": update_data.name}}
        )
    
    # Update client profile
    profile_update = {}
    if update_data.pharmacy_name is not None:
        profile_update["pharmacy_name"] = update_data.pharmacy_name
    if update_data.address is not None:
        profile_update["address"] = update_data.address
    if update_data.whatsapp is not None:
        profile_update["whatsapp"] = update_data.whatsapp
    if update_data.description is not None:
        profile_update["description"] = update_data.description
    
    if profile_update:
        await db.client_profiles.update_one(
            {"user_id": user.user_id},
            {"$set": profile_update}
        )
    
    # Return updated data
    updated_user = await db.users.find_one({"user_id": user.user_id}, {"_id": 0, "password_hash": 0})
    updated_profile = await db.client_profiles.find_one({"user_id": user.user_id}, {"_id": 0})
    
    return {
        "user": User(**updated_user) if updated_user else None,
        "profile": ClientProfile(**updated_profile) if updated_profile else None
    }

# Client change password
class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

@api_router.post("/client-profile/change-password")
async def change_my_password(
    password_data: ChangePasswordRequest,
    user: User = Depends(get_current_user)
):
    """Client changes their own password"""
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can use this endpoint")
    
    # Get current user with password hash
    user_doc = await db.users.find_one({"user_id": user.user_id})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Verify current password
    if not pwd_context.verify(password_data.current_password, user_doc["password_hash"]):
        raise HTTPException(status_code=400, detail="Senha atual incorreta")
    
    # Validate new password
    if len(password_data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Nova senha deve ter pelo menos 6 caracteres")
    
    # Update password
    new_hash = pwd_context.hash(password_data.new_password)
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"password_hash": new_hash}}
    )
    
    return {"message": "Senha alterada com sucesso"}

# ===== CLIENT MANAGEMENT (ADMIN) =====

@api_router.get("/admins")
async def get_admins(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    admins = await db.users.find({"role": "admin"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return admins

@api_router.post("/admins")
async def create_admin(
    admin_data: UserCreate,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Check if exists
    existing = await db.users.find_one({"email": admin_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_admin = User(
        user_id=f"user_{uuid.uuid4().hex[:12]}",
        email=admin_data.email,
        name=admin_data.name,
        role="admin",
        status="active",
        created_at=datetime.now(timezone.utc)
    )
    
    user_doc = new_admin.model_dump()
    user_doc["password_hash"] = hash_password(admin_data.password)
    
    await db.users.insert_one(user_doc)
    return new_admin

@api_router.delete("/admins/{admin_id}")
async def delete_admin(admin_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Cannot delete yourself
    if admin_id == user.user_id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    # Check if admin exists
    admin = await db.users.find_one({"user_id": admin_id, "role": "admin"})
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    
    # Delete admin
    await db.users.delete_one({"user_id": admin_id})
    await db.user_sessions.delete_many({"user_id": admin_id})
    
    return {"message": "Admin deleted successfully"}

@api_router.get("/clients")
async def get_clients(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    users = await db.users.find({"role": "client"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    
    # Enrich with profile data (logo_url)
    for user_doc in users:
        profile = await db.client_profiles.find_one({"user_id": user_doc["user_id"]}, {"_id": 0, "logo_url": 1})
        if profile and profile.get("logo_url"):
            user_doc["logo_url"] = profile["logo_url"]
    
    return users

@api_router.post("/clients")
async def create_client(
    client_data: UserCreate,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Check if exists
    existing = await db.users.find_one({"email": client_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = User(
        user_id=f"user_{uuid.uuid4().hex[:12]}",
        email=client_data.email,
        name=client_data.name,
        role="client",
        status="active",
        created_at=datetime.now(timezone.utc)
    )
    
    user_doc = new_user.model_dump()
    user_doc["password_hash"] = hash_password(client_data.password)
    
    await db.users.insert_one(user_doc)
    return new_user

@api_router.get("/clients/{client_id}")
async def get_client(client_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    client_doc = await db.users.find_one({"user_id": client_id}, {"_id": 0, "password_hash": 0})
    if not client_doc:
        raise HTTPException(status_code=404, detail="Client not found")
    
    profile = await db.client_profiles.find_one({"user_id": client_id}, {"_id": 0})
    
    return {
        "user": User(**client_doc),
        "profile": ClientProfile(**profile) if profile else None
    }

@api_router.put("/clients/{client_id}")
async def update_client(
    client_id: str,
    name: Optional[str] = None,
    email: Optional[str] = None,
    status: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    update_data = {}
    if name:
        update_data["name"] = name
    if email:
        # Check if email already exists for another user
        existing = await db.users.find_one({"email": email, "user_id": {"$ne": client_id}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        update_data["email"] = email
    if status:
        update_data["status"] = status
    
    if update_data:
        await db.users.update_one({"user_id": client_id}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"user_id": client_id}, {"_id": 0, "password_hash": 0})
    return User(**updated_user)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Delete user
    result = await db.users.delete_one({"user_id": client_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    
    # Delete related data
    await db.client_profiles.delete_many({"user_id": client_id})
    await db.projects.delete_many({"client_id": client_id})
    await db.tickets.delete_many({"client_id": client_id})
    await db.notifications.delete_many({"user_id": client_id})
    await db.user_sessions.delete_many({"user_id": client_id})
    
    return {"message": "Client deleted successfully"}

# Update client profile (admin)
class ClientProfileUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    status: Optional[str] = None
    pharmacy_name: Optional[str] = None
    address: Optional[str] = None
    whatsapp: Optional[str] = None
    description: Optional[str] = None

@api_router.put("/clients/{client_id}/full")
async def update_client_full(
    client_id: str,
    update_data: ClientProfileUpdate,
    user: User = Depends(get_current_user)
):
    """Update client user and profile information"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Update user data
    user_update = {}
    if update_data.name:
        user_update["name"] = update_data.name
    if update_data.email:
        existing = await db.users.find_one({"email": update_data.email, "user_id": {"$ne": client_id}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        user_update["email"] = update_data.email
    if update_data.status:
        user_update["status"] = update_data.status
    
    if user_update:
        await db.users.update_one({"user_id": client_id}, {"$set": user_update})
    
    # Update profile data
    profile_update = {}
    if update_data.pharmacy_name:
        profile_update["pharmacy_name"] = update_data.pharmacy_name
    if update_data.address:
        profile_update["address"] = update_data.address
    if update_data.whatsapp:
        profile_update["whatsapp"] = update_data.whatsapp
    if update_data.description is not None:
        profile_update["description"] = update_data.description
    
    if profile_update:
        # Create profile if doesn't exist
        existing_profile = await db.client_profiles.find_one({"user_id": client_id})
        if existing_profile:
            await db.client_profiles.update_one({"user_id": client_id}, {"$set": profile_update})
        else:
            profile_data = {
                "user_id": client_id,
                "pharmacy_name": update_data.pharmacy_name or "",
                "address": update_data.address or "",
                "whatsapp": update_data.whatsapp or "",
                "description": update_data.description or "",
                "completed_onboarding": True,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.client_profiles.insert_one(profile_data)
    
    # Return updated data
    updated_user = await db.users.find_one({"user_id": client_id}, {"_id": 0, "password_hash": 0})
    updated_profile = await db.client_profiles.find_one({"user_id": client_id}, {"_id": 0})
    
    return {
        "user": User(**updated_user) if updated_user else None,
        "profile": ClientProfile(**updated_profile) if updated_profile else None
    }

@api_router.post("/clients/{client_id}/logo")
async def upload_client_logo(
    client_id: str,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user)
):
    """Upload logo for a client (admin only)"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Save file
    file_ext = Path(file.filename).suffix
    filename = f"logo_{client_id}{file_ext}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Update profile
    logo_url = f"/api/files/download/{filename}"
    
    # Create profile if doesn't exist
    existing_profile = await db.client_profiles.find_one({"user_id": client_id})
    if existing_profile:
        await db.client_profiles.update_one(
            {"user_id": client_id},
            {"$set": {"logo_url": logo_url}}
        )
    else:
        profile_data = {
            "user_id": client_id,
            "pharmacy_name": "",
            "address": "",
            "whatsapp": "",
            "description": "",
            "logo_url": logo_url,
            "completed_onboarding": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.client_profiles.insert_one(profile_data)
    
    return {"logo_url": logo_url}

# Admin profile photo
@api_router.post("/admins/{admin_id}/photo")
async def upload_admin_photo(
    admin_id: str,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user)
):
    """Upload profile photo for an admin"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Save file
    file_ext = Path(file.filename).suffix
    filename = f"admin_photo_{admin_id}{file_ext}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Update admin user
    photo_url = f"/api/files/download/{filename}"
    await db.users.update_one(
        {"user_id": admin_id},
        {"$set": {"photo_url": photo_url}}
    )
    
    return {"photo_url": photo_url}

@api_router.put("/admins/{admin_id}")
async def update_admin(
    admin_id: str,
    name: Optional[str] = None,
    email: Optional[str] = None,
    user: User = Depends(get_current_user)
):
    """Update admin information"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    update_data = {}
    if name:
        update_data["name"] = name
    if email:
        existing = await db.users.find_one({"email": email, "user_id": {"$ne": admin_id}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        update_data["email"] = email
    
    if update_data:
        await db.users.update_one({"user_id": admin_id}, {"$set": update_data})
    
    updated_admin = await db.users.find_one({"user_id": admin_id}, {"_id": 0, "password_hash": 0})
    return updated_admin

# ===== PROJECT ROUTES =====

# Default project template
DEFAULT_PROJECT_PHASES = [
    {"name": "Aguardando Visita Medição e Fotos", "description": "Agendamento e realização da visita técnica para medições e registro fotográfico", "estimated_days": 3, "status": "pending"},
    {"name": "Desenvolvimento do Projeto", "description": "Criação do projeto arquitetônico e detalhamento técnico", "estimated_days": 7, "status": "pending"},
    {"name": "Apresentação de Projetos", "description": "Apresentação do projeto final para aprovação do cliente", "estimated_days": 2, "status": "pending"},
    {"name": "Orçamentos", "description": "Elaboração de orçamentos detalhados de materiais e mão de obra", "estimated_days": 5, "status": "pending"},
    {"name": "Inicio da Obra", "description": "Início oficial da execução da obra", "estimated_days": 1, "status": "pending"},
    {"name": "Demolição", "description": "Demolição de estruturas antigas e preparação do espaço", "estimated_days": 3, "status": "pending"},
    {"name": "Alvenaria", "description": "Execução de paredes e estruturas de alvenaria", "estimated_days": 7, "status": "pending"},
    {"name": "Elétrica", "description": "Instalação completa do sistema elétrico", "estimated_days": 5, "status": "pending"},
    {"name": "Hidráulica", "description": "Instalação de encanamentos e sistema hidráulico", "estimated_days": 5, "status": "pending"},
    {"name": "Ar-Condicionado", "description": "Instalação do sistema de climatização", "estimated_days": 4, "status": "pending"},
    {"name": "Gesso", "description": "Aplicação de gesso e acabamentos de teto", "estimated_days": 5, "status": "pending"},
    {"name": "Pintura", "description": "Pintura completa de paredes e tetos", "estimated_days": 7, "status": "pending"},
    {"name": "Piso", "description": "Instalação de pisos e revestimentos", "estimated_days": 5, "status": "pending"},
    {"name": "Marcenaria", "description": "Instalação de móveis planejados e marcenaria", "estimated_days": 10, "status": "pending"},
    {"name": "Granito e Mármores", "description": "Instalação de bancadas e revestimentos em pedra", "estimated_days": 4, "status": "pending"},
    {"name": "Forro e Iluminação", "description": "Instalação de forro e sistema de iluminação", "estimated_days": 6, "status": "pending"},
    {"name": "Fachada", "description": "Execução da fachada e identificação externa", "estimated_days": 8, "status": "pending"},
    {"name": "Comunicação Visual", "description": "Instalação de letreiros e sinalização", "estimated_days": 4, "status": "pending"},
    {"name": "Limpeza Final", "description": "Limpeza completa e preparação para entrega", "estimated_days": 2, "status": "pending"},
    {"name": "Entrega de Obra", "description": "Vistoria final e entrega oficial da obra", "estimated_days": 1, "status": "pending"},
]

# New default template with Sectors > Processes > Steps
DEFAULT_SECTORS_TEMPLATE = {
    "sectors": [
        {
            "sector_type": "obra",
            "name": "Obra",
            "order": 0,
            "processes": [
                {
                    "name": "Medição",
                    "description": "Levantamento de medidas do local",
                    "order": 0,
                    "steps": [
                        {"name": "Visita Técnica", "description": "Visita ao local para levantamento inicial", "estimated_days": 1, "status": "pending"},
                        {"name": "Medição Completa", "description": "Medição detalhada de todos os ambientes", "estimated_days": 1, "status": "pending"},
                    ]
                },
                {
                    "name": "Piso",
                    "description": "Instalação de pisos e revestimentos",
                    "order": 1,
                    "steps": [
                        {"name": "Compra do Material", "description": "Aquisição de pisos e materiais", "estimated_days": 3, "status": "pending"},
                        {"name": "Preparação do Contrapiso", "description": "Nivelamento e preparação da base", "estimated_days": 2, "status": "pending"},
                        {"name": "Assentamento", "description": "Instalação do piso", "estimated_days": 5, "status": "pending"},
                    ]
                },
                {
                    "name": "Alvenaria",
                    "description": "Construção de paredes e estruturas",
                    "order": 2,
                    "steps": [
                        {"name": "Compra do Material", "description": "Aquisição de tijolos e materiais", "estimated_days": 2, "status": "pending"},
                        {"name": "Construção", "description": "Execução das paredes", "estimated_days": 7, "status": "pending"},
                    ]
                },
                {
                    "name": "Elétrica",
                    "description": "Sistema elétrico completo",
                    "order": 3,
                    "steps": [
                        {"name": "Projeto Elétrico", "description": "Elaboração do projeto", "estimated_days": 2, "status": "pending"},
                        {"name": "Passagem de Fiação", "description": "Instalação de eletrodutos e fiação", "estimated_days": 3, "status": "pending"},
                        {"name": "Instalação de Quadros", "description": "Montagem do quadro de distribuição", "estimated_days": 2, "status": "pending"},
                    ]
                },
                {
                    "name": "Hidráulica",
                    "description": "Sistema hidráulico completo",
                    "order": 4,
                    "steps": [
                        {"name": "Projeto Hidráulico", "description": "Elaboração do projeto", "estimated_days": 1, "status": "pending"},
                        {"name": "Instalação", "description": "Execução da instalação", "estimated_days": 4, "status": "pending"},
                    ]
                },
                {
                    "name": "Pintura",
                    "description": "Pintura completa do ambiente",
                    "order": 5,
                    "steps": [
                        {"name": "Preparação", "description": "Lixamento e massa corrida", "estimated_days": 3, "status": "pending"},
                        {"name": "Pintura Final", "description": "Aplicação de tinta", "estimated_days": 4, "status": "pending"},
                    ]
                },
            ]
        },
        {
            "sector_type": "movelaria",
            "name": "Movelaria",
            "order": 1,
            "processes": [
                {
                    "name": "Projeto de Móveis",
                    "description": "Desenvolvimento do projeto",
                    "order": 0,
                    "steps": [
                        {"name": "Briefing", "description": "Levantamento das necessidades", "estimated_days": 1, "status": "pending"},
                        {"name": "Projeto 3D", "description": "Criação do projeto em 3D", "estimated_days": 3, "status": "pending"},
                        {"name": "Aprovação", "description": "Aprovação pelo cliente", "estimated_days": 2, "status": "pending"},
                    ]
                },
                {
                    "name": "Fabricação",
                    "description": "Produção dos móveis",
                    "order": 1,
                    "steps": [
                        {"name": "Compra de Materiais", "description": "Aquisição de MDF e ferragens", "estimated_days": 5, "status": "pending"},
                        {"name": "Corte e Montagem", "description": "Corte e montagem na fábrica", "estimated_days": 10, "status": "pending"},
                    ]
                },
                {
                    "name": "Instalação",
                    "description": "Montagem no local",
                    "order": 2,
                    "steps": [
                        {"name": "Transporte", "description": "Entrega dos móveis", "estimated_days": 1, "status": "pending"},
                        {"name": "Montagem Final", "description": "Instalação completa", "estimated_days": 5, "status": "pending"},
                        {"name": "Ajustes", "description": "Ajustes finais", "estimated_days": 2, "status": "pending"},
                    ]
                },
            ]
        },
        {
            "sector_type": "visual",
            "name": "Visual",
            "order": 2,
            "processes": [
                {
                    "name": "Fachada",
                    "description": "Execução da fachada externa",
                    "order": 0,
                    "steps": [
                        {"name": "Projeto de Fachada", "description": "Desenvolvimento do projeto", "estimated_days": 3, "status": "pending"},
                        {"name": "Produção", "description": "Fabricação dos elementos", "estimated_days": 7, "status": "pending"},
                        {"name": "Instalação", "description": "Montagem da fachada", "estimated_days": 3, "status": "pending"},
                    ]
                },
                {
                    "name": "Comunicação Visual Interna",
                    "description": "Sinalização interna",
                    "order": 1,
                    "steps": [
                        {"name": "Projeto", "description": "Criação do projeto de sinalização", "estimated_days": 2, "status": "pending"},
                        {"name": "Produção", "description": "Fabricação dos materiais", "estimated_days": 5, "status": "pending"},
                        {"name": "Instalação", "description": "Instalação de placas e letreiros", "estimated_days": 2, "status": "pending"},
                    ]
                },
                {
                    "name": "Iluminação",
                    "description": "Sistema de iluminação decorativa",
                    "order": 2,
                    "steps": [
                        {"name": "Projeto Luminotécnico", "description": "Projeto de iluminação", "estimated_days": 2, "status": "pending"},
                        {"name": "Compra de Luminárias", "description": "Aquisição das luminárias", "estimated_days": 3, "status": "pending"},
                        {"name": "Instalação", "description": "Instalação do sistema", "estimated_days": 3, "status": "pending"},
                    ]
                },
            ]
        },
        {
            "sector_type": "marketing",
            "name": "Marketing",
            "order": 3,
            "processes": [
                {
                    "name": "Identidade Visual",
                    "description": "Desenvolvimento da marca",
                    "order": 0,
                    "steps": [
                        {"name": "Briefing de Marca", "description": "Levantamento de informações", "estimated_days": 1, "status": "pending"},
                        {"name": "Criação de Logo", "description": "Desenvolvimento do logotipo", "estimated_days": 5, "status": "pending"},
                        {"name": "Manual de Marca", "description": "Criação do manual", "estimated_days": 3, "status": "pending"},
                    ]
                },
                {
                    "name": "Material Gráfico",
                    "description": "Produção de materiais impressos",
                    "order": 1,
                    "steps": [
                        {"name": "Design de Materiais", "description": "Criação de cartões, folders", "estimated_days": 3, "status": "pending"},
                        {"name": "Impressão", "description": "Produção gráfica", "estimated_days": 5, "status": "pending"},
                    ]
                },
                {
                    "name": "Presença Digital",
                    "description": "Marketing digital",
                    "order": 2,
                    "steps": [
                        {"name": "Criação de Redes Sociais", "description": "Configuração de perfis", "estimated_days": 2, "status": "pending"},
                        {"name": "Conteúdo Inicial", "description": "Criação de posts", "estimated_days": 3, "status": "pending"},
                        {"name": "Lançamento", "description": "Divulgação da inauguração", "estimated_days": 2, "status": "pending"},
                    ]
                },
            ]
        },
    ]
}

@api_router.get("/projects")
async def get_projects(user: User = Depends(get_current_user)):
    if user.role == "admin":
        projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    else:
        projects = await db.projects.find({"client_id": user.user_id}, {"_id": 0}).to_list(1000)
    return projects

@api_router.post("/projects")
async def create_project(
    project_data: ProjectCreate,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    project = Project(
        project_id=f"proj_{uuid.uuid4().hex[:12]}",
        client_id=project_data.client_id,
        title=project_data.title,
        start_date=project_data.start_date or datetime.now(timezone.utc),
        created_at=datetime.now(timezone.utc)
    )
    
    await db.projects.insert_one(project.model_dump())
    
    # Notify client
    await create_notification(
        user_id=project_data.client_id,
        title="Novo Projeto Criado",
        message=f"O projeto '{project.title}' foi criado."
    )
    
    return project

@api_router.post("/projects/{project_id}/import-template")
async def import_project_template(
    project_id: str,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Check if project exists
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get template from database
    template = await db.project_template.find_one({"template_id": "default_template"}, {"_id": 0})
    
    if not template:
        # Use default if not found
        template_phases = DEFAULT_PROJECT_PHASES
    else:
        template_phases = template["phases"]
    
    # Delete existing phases
    await db.phases.delete_many({"project_id": project_id})
    
    # Create phases from template
    phases_created = []
    for idx, phase_template in enumerate(template_phases):
        phase = Phase(
            phase_id=f"phase_{uuid.uuid4().hex[:12]}",
            project_id=project_id,
            order=idx,
            name=phase_template["name"],
            description=phase_template["description"],
            estimated_days=phase_template["estimated_days"],
            status=phase_template["status"],
            created_at=datetime.now(timezone.utc)
        )
        await db.phases.insert_one(phase.model_dump())
        phases_created.append(phase)
    
    # Notify client
    await create_notification(
        user_id=project["client_id"],
        title="Fases do Projeto Importadas",
        message=f"As fases do projeto '{project['title']}' foram importadas com sucesso."
    )
    
    return {"message": f"{len(phases_created)} fases importadas com sucesso", "phases": phases_created}

@api_router.get("/projects/{project_id}")
async def get_project(project_id: str, user: User = Depends(get_current_user)):
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check access
    if user.role != "admin" and project["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return Project(**project)

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Delete project
    await db.projects.delete_one({"project_id": project_id})
    
    # Delete related data
    await db.phases.delete_many({"project_id": project_id})
    await db.files.delete_many({"project_id": project_id})
    
    # Notify client
    await create_notification(
        user_id=project["client_id"],
        title="Projeto Removido",
        message=f"O projeto '{project['title']}' foi removido."
    )
    
    return {"message": "Project deleted successfully"}

# Update project
class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    start_date: Optional[str] = None

@api_router.put("/projects/{project_id}")
async def update_project(project_id: str, project_data: ProjectUpdate, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    update_data = {}
    if project_data.title:
        update_data["title"] = project_data.title
    if project_data.start_date:
        update_data["start_date"] = project_data.start_date
    
    if update_data:
        await db.projects.update_one(
            {"project_id": project_id},
            {"$set": update_data}
        )
        
        # Notify client about project update
        await create_notification(
            user_id=project["client_id"],
            title="Projeto Atualizado",
            message=f"O projeto '{update_data.get('title', project['title'])}' foi atualizado."
        )
    
    updated_project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    return updated_project

# ===== PROJECT SECTORS ROUTES (New Structure) =====

@api_router.get("/projects/{project_id}/sectors")
async def get_project_sectors(project_id: str, user: User = Depends(get_current_user)):
    """Get all sectors with their processes and steps for a project"""
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if user.role != "admin" and project["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    sectors = await db.project_sectors.find({"project_id": project_id}, {"_id": 0}).sort("order", 1).to_list(100)
    return sectors

@api_router.post("/projects/{project_id}/import-sectors-template")
async def import_sectors_template(project_id: str, user: User = Depends(get_current_user)):
    """Import the default sectors template to a project"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get template from database or use default
    template = await db.sectors_template.find_one({"template_id": "sectors_template"}, {"_id": 0})
    if not template:
        template = DEFAULT_SECTORS_TEMPLATE
    
    # Delete existing sectors for this project
    await db.project_sectors.delete_many({"project_id": project_id})
    
    # Create sectors from template
    sectors_created = []
    for sector_template in template["sectors"]:
        sector_id = f"sector_{uuid.uuid4().hex[:12]}"
        
        processes = []
        for process_template in sector_template.get("processes", []):
            process_id = f"process_{uuid.uuid4().hex[:12]}"
            
            steps = []
            for step_idx, step_template in enumerate(process_template.get("steps", [])):
                step = {
                    "step_id": f"step_{uuid.uuid4().hex[:12]}",
                    "process_id": process_id,
                    "order": step_idx,
                    "name": step_template["name"],
                    "description": step_template["description"],
                    "estimated_days": step_template["estimated_days"],
                    "status": step_template.get("status", "pending")
                }
                steps.append(step)
            
            process = {
                "process_id": process_id,
                "sector_id": sector_id,
                "order": process_template["order"],
                "name": process_template["name"],
                "description": process_template["description"],
                "steps": steps
            }
            processes.append(process)
        
        sector = {
            "sector_id": sector_id,
            "project_id": project_id,
            "sector_type": sector_template["sector_type"],
            "name": sector_template["name"],
            "order": sector_template["order"],
            "processes": processes,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.project_sectors.insert_one(sector)
        # Remove _id before adding to response
        sector.pop('_id', None)
        sectors_created.append(sector)
    
    await create_notification(
        user_id=project["client_id"],
        title="Estrutura do Projeto Importada",
        message=f"Os setores do projeto '{project['title']}' foram configurados."
    )
    
    return {"message": f"{len(sectors_created)} setores importados com sucesso", "sectors": sectors_created}

# Create new sector for a project
class SectorCreate(BaseModel):
    sector_type: str
    name: str
    icon_url: Optional[str] = None
    color: Optional[str] = None  # hex color like "#ff6b6b"

@api_router.post("/projects/{project_id}/sectors")
async def create_sector(project_id: str, sector_data: SectorCreate, user: User = Depends(get_current_user)):
    """Create a new sector for a project"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get max order
    existing_sectors = await db.project_sectors.find({"project_id": project_id}).to_list(100)
    max_order = max([s.get("order", 0) for s in existing_sectors], default=-1)
    
    sector_id = f"sector_{uuid.uuid4().hex[:12]}"
    sector = {
        "sector_id": sector_id,
        "project_id": project_id,
        "sector_type": sector_data.sector_type,
        "name": sector_data.name,
        "icon_url": sector_data.icon_url,
        "color": sector_data.color,
        "order": max_order + 1,
        "processes": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.project_sectors.insert_one(sector)
    sector.pop('_id', None)
    
    return sector

@api_router.post("/sectors/upload-icon")
async def upload_sector_icon(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user)
):
    """Upload a custom icon for a sector"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Validate file type
    allowed_types = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="File type not allowed. Use PNG, JPG, SVG or WebP")
    
    # Save file
    filename = f"sector_icon_{uuid.uuid4().hex[:12]}_{file.filename}"
    file_path = UPLOAD_DIR / filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    return {"icon_url": f"/api/files/download/{filename}"}

@api_router.delete("/projects/{project_id}/sectors/{sector_id}")
async def delete_sector(project_id: str, sector_id: str, user: User = Depends(get_current_user)):
    """Delete a sector from a project"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.project_sectors.delete_one({"sector_id": sector_id, "project_id": project_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Sector not found")
    
    return {"message": "Sector deleted successfully"}

@api_router.put("/projects/{project_id}/sectors/{sector_id}/processes/{process_id}/steps/{step_id}")
async def update_step_status(
    project_id: str,
    sector_id: str,
    process_id: str,
    step_id: str,
    status: str,
    user: User = Depends(get_current_user)
):
    """Update a step's status"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    if status not in ["pending", "in_progress", "completed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    # Find the sector and update the specific step
    sector = await db.project_sectors.find_one({"sector_id": sector_id, "project_id": project_id})
    if not sector:
        raise HTTPException(status_code=404, detail="Sector not found")
    
    # Update the step in the nested structure
    updated = False
    for process in sector.get("processes", []):
        if process["process_id"] == process_id:
            for step in process.get("steps", []):
                if step["step_id"] == step_id:
                    step["status"] = status
                    updated = True
                    break
    
    if not updated:
        raise HTTPException(status_code=404, detail="Step not found")
    
    await db.project_sectors.update_one(
        {"sector_id": sector_id},
        {"$set": {"processes": sector["processes"]}}
    )
    
    return {"message": "Step updated successfully"}

@api_router.post("/projects/{project_id}/sectors/{sector_id}/processes")
async def add_process_to_sector(
    project_id: str,
    sector_id: str,
    process_data: ProcessCreate,
    user: User = Depends(get_current_user)
):
    """Add a new process to a sector"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    sector = await db.project_sectors.find_one({"sector_id": sector_id, "project_id": project_id})
    if not sector:
        raise HTTPException(status_code=404, detail="Sector not found")
    
    process_id = f"process_{uuid.uuid4().hex[:12]}"
    max_order = max([p["order"] for p in sector.get("processes", [])], default=-1)
    
    steps = []
    for idx, step_data in enumerate(process_data.steps):
        steps.append({
            "step_id": f"step_{uuid.uuid4().hex[:12]}",
            "process_id": process_id,
            "order": idx,
            "name": step_data.name,
            "description": step_data.description,
            "estimated_days": step_data.estimated_days,
            "status": step_data.status
        })
    
    new_process = {
        "process_id": process_id,
        "sector_id": sector_id,
        "order": max_order + 1,
        "name": process_data.name,
        "description": process_data.description,
        "steps": steps
    }
    
    await db.project_sectors.update_one(
        {"sector_id": sector_id},
        {"$push": {"processes": new_process}}
    )
    
    return new_process

@api_router.post("/projects/{project_id}/sectors/{sector_id}/processes/{process_id}/steps")
async def add_step_to_process(
    project_id: str,
    sector_id: str,
    process_id: str,
    step_data: StepCreate,
    user: User = Depends(get_current_user)
):
    """Add a new step to a process"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    sector = await db.project_sectors.find_one({"sector_id": sector_id, "project_id": project_id})
    if not sector:
        raise HTTPException(status_code=404, detail="Sector not found")
    
    # Find the process and add the step
    for process in sector.get("processes", []):
        if process["process_id"] == process_id:
            max_order = max([s["order"] for s in process.get("steps", [])], default=-1)
            new_step = {
                "step_id": f"step_{uuid.uuid4().hex[:12]}",
                "process_id": process_id,
                "order": max_order + 1,
                "name": step_data.name,
                "description": step_data.description,
                "estimated_days": step_data.estimated_days,
                "status": step_data.status
            }
            process["steps"].append(new_step)
            
            await db.project_sectors.update_one(
                {"sector_id": sector_id},
                {"$set": {"processes": sector["processes"]}}
            )
            
            return new_step
    
    raise HTTPException(status_code=404, detail="Process not found")

@api_router.delete("/projects/{project_id}/sectors/{sector_id}/processes/{process_id}")
async def delete_process(
    project_id: str,
    sector_id: str,
    process_id: str,
    user: User = Depends(get_current_user)
):
    """Delete a process from a sector"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.project_sectors.update_one(
        {"sector_id": sector_id, "project_id": project_id},
        {"$pull": {"processes": {"process_id": process_id}}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Process not found")
    
    return {"message": "Process deleted successfully"}

@api_router.delete("/projects/{project_id}/sectors/{sector_id}/processes/{process_id}/steps/{step_id}")
async def delete_step(
    project_id: str,
    sector_id: str,
    process_id: str,
    step_id: str,
    user: User = Depends(get_current_user)
):
    """Delete a step from a process"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    sector = await db.project_sectors.find_one({"sector_id": sector_id, "project_id": project_id})
    if not sector:
        raise HTTPException(status_code=404, detail="Sector not found")
    
    for process in sector.get("processes", []):
        if process["process_id"] == process_id:
            process["steps"] = [s for s in process.get("steps", []) if s["step_id"] != step_id]
            
            await db.project_sectors.update_one(
                {"sector_id": sector_id},
                {"$set": {"processes": sector["processes"]}}
            )
            
            return {"message": "Step deleted successfully"}
    
    raise HTTPException(status_code=404, detail="Process not found")

# ===== SECTORS TEMPLATE ROUTES =====

@api_router.get("/sectors-template")
async def get_sectors_template(user: User = Depends(get_current_user)):
    """Get the sectors template for editing"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    template = await db.sectors_template.find_one({"template_id": "sectors_template"}, {"_id": 0})
    
    if not template:
        template = {
            "template_id": "sectors_template",
            "name": "Template de Setores Padrão",
            "sectors": DEFAULT_SECTORS_TEMPLATE["sectors"],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        await db.sectors_template.insert_one(template)
    
    return template

@api_router.put("/sectors-template")
async def update_sectors_template(
    sectors: List[dict],
    user: User = Depends(get_current_user)
):
    """Update the sectors template"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    template = {
        "template_id": "sectors_template",
        "name": "Template de Setores Padrão",
        "sectors": sectors,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.sectors_template.update_one(
        {"template_id": "sectors_template"},
        {"$set": template},
        upsert=True
    )
    
    return {"message": "Template atualizado com sucesso"}

@api_router.post("/sectors-template/reset")
async def reset_sectors_template(user: User = Depends(get_current_user)):
    """Reset the sectors template to default"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    template = {
        "template_id": "sectors_template",
        "name": "Template de Setores Padrão",
        "sectors": DEFAULT_SECTORS_TEMPLATE["sectors"],
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.sectors_template.update_one(
        {"template_id": "sectors_template"},
        {"$set": template},
        upsert=True
    )
    
    return {"message": "Template resetado para o padrão"}

@api_router.get("/project-template")
async def get_project_template(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Try to get template from database
    template = await db.project_template.find_one({}, {"_id": 0})
    
    if not template:
        # Initialize with default template
        template = {
            "template_id": "default_template",
            "name": "Projeto Padrão de Farmácia",
            "phases": DEFAULT_PROJECT_PHASES,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.project_template.insert_one(template)
    
    return template

@api_router.put("/project-template")
async def update_project_template(
    phases: List[dict],
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Validate phases
    for phase in phases:
        if not all(k in phase for k in ["name", "description", "estimated_days", "status"]):
            raise HTTPException(status_code=400, detail="Invalid phase format")
    
    # Update or create template
    template = {
        "template_id": "default_template",
        "name": "Projeto Padrão de Farmácia",
        "phases": phases,
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.project_template.update_one(
        {"template_id": "default_template"},
        {"$set": template},
        upsert=True
    )
    
    return {"message": "Template atualizado com sucesso", "phases_count": len(phases)}

@api_router.post("/project-template/reset")
async def reset_project_template(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Reset to default
    template = {
        "template_id": "default_template",
        "name": "Projeto Padrão de Farmácia",
        "phases": DEFAULT_PROJECT_PHASES,
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.project_template.update_one(
        {"template_id": "default_template"},
        {"$set": template},
        upsert=True
    )
    
    return {"message": "Template resetado para padrão", "phases_count": len(DEFAULT_PROJECT_PHASES)}

# ===== PHASE ROUTES =====

@api_router.get("/projects/{project_id}/phases")
async def get_phases(project_id: str, user: User = Depends(get_current_user)):
    # Check project access
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if user.role != "admin" and project["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    phases = await db.phases.find({"project_id": project_id}, {"_id": 0}).sort("order", 1).to_list(1000)
    return phases

@api_router.post("/projects/{project_id}/phases")
async def create_phase(
    project_id: str,
    phase_data: PhaseCreate,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Get max order
    phases = await db.phases.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    max_order = max([p["order"] for p in phases], default=-1)
    
    phase = Phase(
        phase_id=f"phase_{uuid.uuid4().hex[:12]}",
        project_id=project_id,
        order=max_order + 1,
        name=phase_data.name,
        description=phase_data.description,
        estimated_days=phase_data.estimated_days,
        status=phase_data.status,
        created_at=datetime.now(timezone.utc)
    )
    
    await db.phases.insert_one(phase.model_dump())
    return phase

@api_router.put("/phases/{phase_id}")
async def update_phase(
    phase_id: str,
    phase_update: PhaseUpdate,
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    phase = await db.phases.find_one({"phase_id": phase_id}, {"_id": 0})
    if not phase:
        raise HTTPException(status_code=404, detail="Phase not found")
    
    update_data = {k: v for k, v in phase_update.model_dump().items() if v is not None}
    
    if update_data:
        await db.phases.update_one({"phase_id": phase_id}, {"$set": update_data})
        
        # Notify client if status changed
        if "status" in update_data:
            project = await db.projects.find_one({"project_id": phase["project_id"]}, {"_id": 0})
            if project:
                await create_notification(
                    user_id=project["client_id"],
                    title="Atualização de Fase",
                    message=f"A fase '{phase['name']}' foi atualizada para '{update_data['status']}'."
                )
                
                # Send WhatsApp
                client_profile = await db.client_profiles.find_one({"user_id": project["client_id"]}, {"_id": 0})
                if client_profile and client_profile.get("whatsapp"):
                    await send_whatsapp_notification(
                        client_profile["whatsapp"],
                        f"Olá! A fase '{phase['name']}' do seu projeto foi atualizada para '{update_data['status']}'. Acesse o portal para mais detalhes."
                    )
    
    updated_phase = await db.phases.find_one({"phase_id": phase_id}, {"_id": 0})
    return Phase(**updated_phase)

@api_router.post("/phases/reorder")
async def reorder_phases(
    phase_orders: List[dict],
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    for item in phase_orders:
        await db.phases.update_one(
            {"phase_id": item["phase_id"]},
            {"$set": {"order": item["order"]}}
        )
    
    return {"message": "Phases reordered"}

@api_router.delete("/phases/{phase_id}")
async def delete_phase(phase_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    result = await db.phases.delete_one({"phase_id": phase_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Phase not found")
    
    return {"message": "Phase deleted"}

# ===== FILE ROUTES =====

@api_router.post("/projects/{project_id}/files")
async def upload_file(
    project_id: str,
    file: UploadFile = File(...),
    user: User = Depends(get_current_user)
):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Save file
    file_id = uuid.uuid4().hex[:12]
    safe_filename = f"{file_id}_{file.filename}"
    file_path = UPLOAD_DIR / safe_filename
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    file_doc = FileDocument(
        file_id=file_id,
        project_id=project_id,
        filename=file.filename,
        file_path=f"/api/files/download/{safe_filename}",
        file_size=file_path.stat().st_size,
        uploaded_at=datetime.now(timezone.utc)
    )
    
    await db.files.insert_one({
        **file_doc.model_dump(),
        "local_path": str(file_path)  # Keep local path for deletion
    })
    
    # Notify client
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if project:
        await create_notification(
            user_id=project["client_id"],
            title="Novo Arquivo",
            message=f"Um novo arquivo '{file.filename}' foi adicionado ao seu projeto."
        )
    
    return file_doc

@api_router.get("/projects/{project_id}/files")
async def get_files(project_id: str, user: User = Depends(get_current_user)):
    # Check access
    project = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if user.role != "admin" and project["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    files = await db.files.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    return files

@api_router.get("/files/download/{filename}")
async def download_file(filename: str):
    file_path = UPLOAD_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(file_path, filename=filename)

@api_router.delete("/files/{file_id}")
async def delete_file(file_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Get file info
    file_doc = await db.files.find_one({"file_id": file_id}, {"_id": 0})
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    
    # Delete physical file - use local_path if available (new format), otherwise extract from file_path
    local_path = file_doc.get("local_path")
    if not local_path:
        # Fallback for old format: file_path might be the full local path
        local_path = file_doc.get("file_path", "")
        if not local_path.startswith("/app"):
            # It's a URL, extract filename and construct path
            filename = local_path.split("/")[-1]
            local_path = str(UPLOAD_DIR / filename)
    
    file_path = Path(local_path)
    if file_path.exists():
        file_path.unlink()
    
    # Delete from database
    await db.files.delete_one({"file_id": file_id})
    
    # Notify client
    project = await db.projects.find_one({"project_id": file_doc["project_id"]}, {"_id": 0})
    if project:
        await create_notification(
            user_id=project["client_id"],
            title="Arquivo Removido",
            message=f"O arquivo '{file_doc['filename']}' foi removido do projeto."
        )
    
    return {"message": "File deleted successfully"}

# ===== TICKET ROUTES =====

@api_router.post("/tickets")
async def create_ticket(
    subject: str = Form(...),
    description: str = Form(...),
    ticket_type: str = Form(...),
    priority: str = Form(...),
    file: Optional[UploadFile] = File(None),
    user: User = Depends(get_current_user)
):
    if user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can create tickets")
    
    attachment_url = None
    if file:
        file_id = uuid.uuid4().hex[:12]
        file_ext = Path(file.filename).suffix
        safe_filename = f"ticket_{file_id}{file_ext}"
        file_path = UPLOAD_DIR / safe_filename
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        attachment_url = f"/api/files/download/{safe_filename}"
    
    ticket = Ticket(
        ticket_id=f"ticket_{uuid.uuid4().hex[:12]}",
        client_id=user.user_id,
        ticket_type=ticket_type,
        priority=priority,
        subject=subject,
        description=description,
        attachment_url=attachment_url,
        status="aberto",
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    
    await db.tickets.insert_one(ticket.model_dump())
    return ticket

@api_router.get("/tickets")
async def get_tickets(user: User = Depends(get_current_user)):
    if user.role == "admin":
        tickets = await db.tickets.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    else:
        tickets = await db.tickets.find({"client_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return tickets

@api_router.get("/tickets/{ticket_id}")
async def get_ticket(ticket_id: str, user: User = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"ticket_id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if user.role != "admin" and ticket["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    return Ticket(**ticket)

@api_router.post("/tickets/{ticket_id}/respond")
async def respond_ticket(
    ticket_id: str,
    response_data: TicketMessage,
    user: User = Depends(get_current_user)
):
    ticket = await db.tickets.find_one({"ticket_id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check permission
    if user.role != "admin" and ticket["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Add message to ticket
    new_message = {
        "message": response_data.message,
        "sender_role": user.role,
        "sender_name": user.name,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Get existing messages or initialize
    messages = ticket.get("messages", [])
    messages.append(new_message)
    
    # Update status if admin is responding
    new_status = "em_atendimento" if user.role == "admin" and ticket["status"] == "aberto" else ticket["status"]
    
    await db.tickets.update_one(
        {"ticket_id": ticket_id},
        {"$set": {
            "messages": messages,
            "status": new_status,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    # Notify the other party
    if user.role == "admin":
        await create_notification(
            user_id=ticket["client_id"],
            title="Nova Resposta no Ticket",
            message=f"Você recebeu uma resposta no ticket '{ticket['subject']}'"
        )
        
        # Send WhatsApp
        client_profile = await db.client_profiles.find_one({"user_id": ticket["client_id"]}, {"_id": 0})
        if client_profile and client_profile.get("whatsapp"):
            await send_whatsapp_notification(
                client_profile["whatsapp"],
                f"Olá! Você recebeu uma resposta no ticket '{ticket['subject']}'. Acesse o portal para ver."
            )
    
    updated_ticket = await db.tickets.find_one({"ticket_id": ticket_id}, {"_id": 0})
    return Ticket(**updated_ticket)

@api_router.post("/tickets/{ticket_id}/resolve")
async def resolve_ticket(ticket_id: str, user: User = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"ticket_id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Check permission: admin can resolve any, client can only resolve their own
    if user.role != "admin" and ticket["client_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.tickets.update_one(
        {"ticket_id": ticket_id},
        {"$set": {
            "status": "fechado",
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    # Notify the other party
    if user.role == "admin":
        await create_notification(
            user_id=ticket["client_id"],
            title="Ticket Resolvido",
            message=f"Seu ticket '{ticket['subject']}' foi marcado como resolvido."
        )
    else:
        # Client resolved it, no need to notify admin for now
        pass
    
    updated_ticket = await db.tickets.find_one({"ticket_id": ticket_id}, {"_id": 0})
    return Ticket(**updated_ticket)

@api_router.delete("/tickets/{ticket_id}")
async def delete_ticket(ticket_id: str, user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    ticket = await db.tickets.find_one({"ticket_id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Delete ticket
    await db.tickets.delete_one({"ticket_id": ticket_id})
    
    # Notify client
    await create_notification(
        user_id=ticket["client_id"],
        title="Ticket Removido",
        message=f"O ticket '{ticket['subject']}' foi removido."
    )
    
    return {"message": "Ticket deleted successfully"}

# ===== NOTIFICATION ROUTES =====

@api_router.get("/notifications")
async def get_notifications(user: User = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return notifications

@api_router.post("/notifications/{notification_id}/read")
async def mark_read(notification_id: str, user: User = Depends(get_current_user)):
    await db.notifications.update_one(
        {"notification_id": notification_id, "user_id": user.user_id},
        {"$set": {"read": True}}
    )
    return {"message": "Marked as read"}

# ===== STATS ROUTES =====

@api_router.get("/stats/admin")
async def get_admin_stats(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    
    total_projects = await db.projects.count_documents({})
    active_clients = await db.users.count_documents({"role": "client", "status": "active"})
    open_tickets = await db.tickets.count_documents({"status": {"$in": ["aberto", "em_atendimento"]}})
    
    return {
        "total_projects": total_projects,
        "active_clients": active_clients,
        "open_tickets": open_tickets
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
