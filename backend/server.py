from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
from passlib.context import CryptContext
import jwt
from enum import Enum
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
SECRET_KEY = "fatina_institute_secret_key_2025"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI(title="معهد فاتنة للدورات التعليمية")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums
class UserRole(str, Enum):
    ADMIN = "admin"
    STUDENT = "student" 
    TEACHER = "teacher"

class Grade(str, Enum):
    NINTH = "ninth"  # التاسع
    LITERARY_BACCALAUREATE = "literary_bac"  # البكالوريا الأدبي
    SCIENTIFIC_BACCALAUREATE = "scientific_bac"  # البكالوريا العلمي

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    password_hash: str
    full_name: str
    role: UserRole
    grade: Optional[Grade] = None  # For students
    phone: Optional[str] = None
    email: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str
    role: UserRole
    grade: Optional[Grade] = None
    phone: Optional[str] = None
    email: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    full_name: str
    role: UserRole
    grade: Optional[Grade] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    created_at: datetime
    is_active: bool

class Subject(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grade: Grade
    created_at: datetime = Field(default_factory=datetime.utcnow)

class SubjectCreate(BaseModel):
    name: str
    grade: Grade

class Grade_Record(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    subject_id: str
    grade_value: float  # من 100
    exam_type: str  # مثل "امتحان شهري", "امتحان نصفي", "امتحان نهائي"
    exam_date: datetime
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    created_by: str  # admin_id

class GradeCreate(BaseModel):
    student_id: str
    subject_id: str
    grade_value: float
    exam_type: str
    exam_date: datetime
    notes: Optional[str] = None

class TeacherSchedule(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    teacher_id: str
    subject_id: str
    grade: Grade
    day_of_week: int  # 0=Monday, 6=Sunday
    start_time: str  # HH:MM format
    end_time: str    # HH:MM format
    room: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

class ScheduleCreate(BaseModel):
    teacher_id: str
    subject_id: str
    grade: Grade
    day_of_week: int
    start_time: str
    end_time: str
    room: Optional[str] = None
    notes: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Helper functions
def serialize_document(doc):
    """Convert MongoDB document to JSON serializable format"""
    if isinstance(doc, dict):
        for key, value in doc.items():
            if isinstance(value, ObjectId):
                doc[key] = str(value)
            elif isinstance(value, dict):
                doc[key] = serialize_document(value)
            elif isinstance(value, list):
                doc[key] = [serialize_document(item) if isinstance(item, dict) else str(item) if isinstance(item, ObjectId) else item for item in value]
    return doc

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"username": username})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=401, detail="Admin access required")
    return current_user

# Authentication Routes
@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"username": user_data.username})
    if not user or not verify_password(user_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user["is_active"]:
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["username"]}, expires_delta=access_token_expires
    )
    
    user_response = UserResponse(**user)
    return Token(access_token=access_token, token_type="bearer", user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return UserResponse(**current_user.dict())

# User Management Routes (Admin only)
@api_router.post("/users", response_model=UserResponse)
async def create_user(user_data: UserCreate, admin: User = Depends(get_admin_user)):
    # Check if username exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    # Create user
    user_dict = user_data.dict()
    user_dict["password_hash"] = get_password_hash(user_data.password)
    del user_dict["password"]
    
    user = User(**user_dict)
    await db.users.insert_one(user.dict())
    return UserResponse(**user.dict())

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(admin: User = Depends(get_admin_user), role: Optional[UserRole] = None, grade: Optional[Grade] = None):
    query = {}
    if role:
        query["role"] = role
    if grade:
        query["grade"] = grade
    
    users = await db.users.find(query).to_list(1000)
    return [UserResponse(**user) for user in users]

@api_router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, admin: User = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(**user)

@api_router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(user_id: str, user_data: dict, admin: User = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Handle password update
    if "password" in user_data:
        user_data["password_hash"] = get_password_hash(user_data["password"])
        del user_data["password"]
    
    await db.users.update_one({"id": user_id}, {"$set": user_data})
    updated_user = await db.users.find_one({"id": user_id})
    return UserResponse(**updated_user)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: User = Depends(get_admin_user)):
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

# Subject Management Routes
@api_router.post("/subjects", response_model=Subject)
async def create_subject(subject_data: SubjectCreate, admin: User = Depends(get_admin_user)):
    subject = Subject(**subject_data.dict())
    await db.subjects.insert_one(subject.dict())
    return subject

@api_router.get("/subjects", response_model=List[Subject])
async def get_subjects(current_user: User = Depends(get_current_user), grade: Optional[Grade] = None):
    query = {}
    if grade:
        query["grade"] = grade
    
    subjects = await db.subjects.find(query).to_list(1000)
    return [Subject(**subject) for subject in subjects]

# Grade Management Routes
@api_router.post("/grades", response_model=Grade_Record)
async def create_grade(grade_data: GradeCreate, admin: User = Depends(get_admin_user)):
    # Verify student and subject exist
    student = await db.users.find_one({"id": grade_data.student_id, "role": "student"})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    subject = await db.subjects.find_one({"id": grade_data.subject_id})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")
    
    grade_dict = grade_data.dict()
    grade_dict["created_by"] = admin.id
    grade = Grade_Record(**grade_dict)
    
    await db.grades.insert_one(grade.dict())
    return grade

@api_router.get("/grades", response_model=List[Grade_Record])
async def get_grades(
    current_user: User = Depends(get_current_user),
    student_id: Optional[str] = None,
    subject_id: Optional[str] = None,
    grade: Optional[Grade] = None
):
    query = {}
    
    # Students can only see their own grades
    if current_user.role == UserRole.STUDENT:
        query["student_id"] = current_user.id
    elif student_id:
        query["student_id"] = student_id
    
    if subject_id:
        query["subject_id"] = subject_id
    
    grades = await db.grades.find(query).to_list(1000)
    return [Grade_Record(**grade) for grade in grades]

@api_router.get("/grades/student/{student_id}", response_model=List[Dict[str, Any]])
async def get_student_grades_with_details(
    student_id: str,
    current_user: User = Depends(get_current_user)
):
    # Students can only see their own grades, admins can see all
    if current_user.role == UserRole.STUDENT and current_user.id != student_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Get grades with subject details
    pipeline = [
        {"$match": {"student_id": student_id}},
        {"$lookup": {
            "from": "subjects",
            "localField": "subject_id",
            "foreignField": "id",
            "as": "subject"
        }},
        {"$unwind": "$subject"},
        {"$sort": {"exam_date": -1}}
    ]
    
    grades = await db.grades.aggregate(pipeline).to_list(1000)
    # Serialize ObjectIds
    return [serialize_document(grade) for grade in grades]

# Teacher Schedule Routes
@api_router.post("/schedules", response_model=TeacherSchedule)
async def create_schedule(schedule_data: ScheduleCreate, admin: User = Depends(get_admin_user)):
    # Verify teacher exists
    teacher = await db.users.find_one({"id": schedule_data.teacher_id, "role": "teacher"})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    schedule = TeacherSchedule(**schedule_data.dict())
    await db.schedules.insert_one(schedule.dict())
    return schedule

@api_router.get("/schedules", response_model=List[Dict[str, Any]])
async def get_schedules(
    current_user: User = Depends(get_current_user),
    teacher_id: Optional[str] = None,
    grade: Optional[Grade] = None
):
    query = {}
    
    # Teachers can only see their own schedules
    if current_user.role == UserRole.TEACHER:
        query["teacher_id"] = current_user.id
    elif teacher_id:
        query["teacher_id"] = teacher_id
    
    if grade:
        query["grade"] = grade
    
    query["is_active"] = True
    
    # Get schedules with teacher and subject details
    pipeline = [
        {"$match": query},
        {"$lookup": {
            "from": "users",
            "localField": "teacher_id",
            "foreignField": "id",
            "as": "teacher"
        }},
        {"$lookup": {
            "from": "subjects",
            "localField": "subject_id",
            "foreignField": "id",
            "as": "subject"
        }},
        {"$unwind": "$teacher"},
        {"$unwind": "$subject"},
        {"$sort": {"day_of_week": 1, "start_time": 1}}
    ]
    
    schedules = await db.schedules.aggregate(pipeline).to_list(1000)
    # Serialize ObjectIds
    return [serialize_document(schedule) for schedule in schedules]

@api_router.get("/schedules/teacher/{teacher_id}/today")
async def get_teacher_today_schedule(
    teacher_id: str,
    current_user: User = Depends(get_current_user)
):
    # Teachers can only see their own schedules
    if current_user.role == UserRole.TEACHER and current_user.id != teacher_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    today = datetime.now().weekday()  # 0=Monday, 6=Sunday
    
    pipeline = [
        {"$match": {
            "teacher_id": teacher_id,
            "day_of_week": today,
            "is_active": True
        }},
        {"$lookup": {
            "from": "subjects",
            "localField": "subject_id",
            "foreignField": "id",
            "as": "subject"
        }},
        {"$unwind": "$subject"},
        {"$sort": {"start_time": 1}}
    ]
    
    schedules = await db.schedules.aggregate(pipeline).to_list(1000)
    # Serialize ObjectIds
    return [serialize_document(schedule) for schedule in schedules]

# Dashboard Routes
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(admin: User = Depends(get_admin_user)):
    total_students = await db.users.count_documents({"role": "student", "is_active": True})
    total_teachers = await db.users.count_documents({"role": "teacher", "is_active": True})
    total_subjects = await db.subjects.count_documents({})
    total_grades = await db.grades.count_documents({})
    
    # Students by grade
    students_by_grade = await db.users.aggregate([
        {"$match": {"role": "student", "is_active": True}},
        {"$group": {"_id": "$grade", "count": {"$sum": 1}}}
    ]).to_list(10)
    
    return {
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_subjects": total_subjects,
        "total_grades": total_grades,
        "students_by_grade": students_by_grade
    }

# Initialize default admin user
@api_router.post("/init")
async def initialize_system():
    # Check if admin exists
    admin_exists = await db.users.find_one({"role": "admin"})
    if admin_exists:
        return {"message": "System already initialized"}
    
    # Create default admin
    admin_data = {
        "username": "admin",
        "password_hash": get_password_hash("admin123"),
        "full_name": "مدير معهد فاتنة",
        "role": "admin",
        "phone": None,
        "email": None
    }
    admin = User(**admin_data)
    await db.users.insert_one(admin.dict())
    
    # Create default subjects
    default_subjects = [
        {"name": "الرياضيات", "grade": "ninth"},
        {"name": "الفيزياء", "grade": "ninth"},
        {"name": "الكيمياء", "grade": "ninth"},
        {"name": "العربي", "grade": "ninth"},
        {"name": "الإنجليزي", "grade": "ninth"},
        
        {"name": "الرياضيات", "grade": "scientific_bac"},
        {"name": "الفيزياء", "grade": "scientific_bac"},
        {"name": "الكيمياء", "grade": "scientific_bac"},
        {"name": "العربي", "grade": "scientific_bac"},
        {"name": "الإنجليزي", "grade": "scientific_bac"},
        
        {"name": "التاريخ", "grade": "literary_bac"},
        {"name": "الجغرافيا", "grade": "literary_bac"},
        {"name": "الفلسفة", "grade": "literary_bac"},
        {"name": "العربي", "grade": "literary_bac"},
        {"name": "الإنجليزي", "grade": "literary_bac"},
    ]
    
    for subject_data in default_subjects:
        subject = Subject(**subject_data)
        await db.subjects.insert_one(subject.dict())
    
    return {"message": "System initialized successfully", "admin_username": "admin", "admin_password": "admin123"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()