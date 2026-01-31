from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Header, Response, Request, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
import aiohttp
import PyPDF2
import io
from PIL import Image
import docx
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL')
if not mongo_url:
    raise ValueError("MONGO_URL not found in environment")

client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'test_database')]

app = FastAPI()
api_router = APIRouter(prefix="/api")

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
if not EMERGENT_LLM_KEY:
    raise ValueError("EMERGENT_LLM_KEY not found")

JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"

# ============ MODELS ============

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    plan: str = "FREE"  # FREE, PAYMENT_PENDING, PAID
    quiz_count: int = 0
    password_hash: Optional[str] = None
    created_at: datetime

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    session_token: str
    user_id: str
    expires_at: datetime
    created_at: datetime

class PaymentRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    payment_id: str
    user_id: str
    upi_transaction_id: Optional[str] = None
    screenshot_url: Optional[str] = None
    status: str = "PENDING"  # PENDING, APPROVED, REJECTED
    created_at: datetime

class Quiz(BaseModel):
    model_config = ConfigDict(extra="ignore")
    quiz_id: str
    user_id: str
    title: str
    questions: List[Dict[str, Any]]
    settings: Dict[str, Any]
    created_at: datetime

# Request/Response Models
class SignupRequest(BaseModel):
    email: str
    password: str
    name: str

class LoginRequest(BaseModel):
    email: str
    password: str

class SessionRequest(BaseModel):
    session_id: str

class PaymentProofRequest(BaseModel):
    upi_transaction_id: Optional[str] = None
    screenshot_url: Optional[str] = None

class QuizGenerateRequest(BaseModel):
    extracted_content: str
    purpose: str
    question_type: str
    num_questions: int
    difficulty: str
    with_explanation: bool
    quiz_mode: str
    title: str

class QuizSettings(BaseModel):
    purpose: str
    question_type: str
    difficulty: str
    with_explanation: bool
    quiz_mode: str

# ============ AUTH HELPERS ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request, authorization: Optional[str] = Header(None)) -> User:
    # Try cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token and authorization:
        if authorization.startswith("Bearer "):
            session_token = authorization.replace("Bearer ", "")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check if it's an Emergent session or JWT
    if session_token.startswith("test_session_"):
        # Emergent-style session
        session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if not session_doc:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        expires_at = session_doc["expires_at"]
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        
        user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user_doc)
    else:
        # JWT token
        try:
            payload = jwt.decode(session_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user_id = payload["user_id"]
            user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
            if not user_doc:
                raise HTTPException(status_code=401, detail="User not found")
            return User(**user_doc)
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            raise HTTPException(status_code=401, detail="Invalid token")

# ============ AUTH ROUTES ============

@api_router.post("/auth/signup")
async def signup(req: SignupRequest):
    # Check if user exists
    existing = await db.users.find_one({"email": req.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user = User(
        user_id=user_id,
        email=req.email,
        name=req.name,
        password_hash=hash_password(req.password),
        plan="FREE",
        quiz_count=0,
        created_at=datetime.now(timezone.utc)
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    token = create_jwt_token(user_id)
    user_response = user.model_dump(exclude={"password_hash"})
    user_response['created_at'] = user_response['created_at'].isoformat()
    response = JSONResponse({"user": user_response, "token": token})
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    return response

@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user_doc = await db.users.find_one({"email": req.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user_doc.get('password_hash'):
        raise HTTPException(status_code=401, detail="Please use Google login")
    
    if not verify_password(req.password, user_doc['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**user_doc)
    token = create_jwt_token(user.user_id)
    
    user_response = user.model_dump(exclude={"password_hash"})
    user_response['created_at'] = user_response['created_at'].isoformat()
    response = JSONResponse({"user": user_response, "token": token})
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    return response

@api_router.post("/auth/session")
async def create_session_from_oauth(req: SessionRequest, response: Response):
    # Call Emergent Auth API
    async with aiohttp.ClientSession() as session:
        async with session.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": req.session_id}
        ) as resp:
            if resp.status != 200:
                raise HTTPException(status_code=401, detail="Invalid session ID")
            data = await resp.json()
    
    # Check if user exists
    user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    
    if user_doc:
        # Update existing user
        user_id = user_doc["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": data["name"], "picture": data["picture"]}}
        )
    else:
        # Create new user
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = User(
            user_id=user_id,
            email=data["email"],
            name=data["name"],
            picture=data.get("picture"),
            plan="FREE",
            quiz_count=0,
            created_at=datetime.now(timezone.utc)
        )
        user_dict = new_user.model_dump()
        user_dict['created_at'] = user_dict['created_at'].isoformat()
        await db.users.insert_one(user_dict)
    
    # Create session
    session_token = data["session_token"]
    session = UserSession(
        session_token=session_token,
        user_id=user_id,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
        created_at=datetime.now(timezone.utc)
    )
    
    session_dict = session.model_dump()
    session_dict['expires_at'] = session_dict['expires_at'].isoformat()
    session_dict['created_at'] = session_dict['created_at'].isoformat()
    await db.user_sessions.insert_one(session_dict)
    
    # Get updated user
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    user = User(**user_doc)
    
    # Set cookie
    user_response = user.model_dump(exclude={"password_hash"})
    user_response['created_at'] = user_response['created_at'].isoformat()
    json_response = JSONResponse({"user": user_response})
    json_response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    return json_response

@api_router.get("/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    user_response = user.model_dump(exclude={"password_hash"})
    user_response['created_at'] = user_response['created_at'].isoformat()
    return user_response

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    json_response = JSONResponse({"message": "Logged out"})
    json_response.delete_cookie("session_token", path="/")
    return json_response

# ============ FILE EXTRACTION ============

async def extract_text_from_pdf(file_bytes: bytes) -> str:
    try:
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        return text.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to extract PDF: {str(e)}")

async def extract_text_from_docx(file_bytes: bytes) -> str:
    try:
        doc = docx.Document(io.BytesIO(file_bytes))
        text = "\n".join([para.text for para in doc.paragraphs])
        return text.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to extract DOCX: {str(e)}")

async def extract_text_from_image(file_path: str) -> str:
    try:
        # Use Gemini with FileContentWithMimeType for OCR
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"ocr_{uuid.uuid4().hex[:8]}",
            system_message="You are an OCR assistant. Extract all text from the image accurately."
        ).with_model("gemini", "gemini-2.5-flash")
        
        file_content = FileContentWithMimeType(
            file_path=file_path,
            mime_type="image/jpeg"
        )
        
        message = UserMessage(
            text="Extract all text from this image. Return only the extracted text, no additional commentary.",
            file_contents=[file_content]
        )
        
        response = await chat.send_message(message)
        return response.strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to extract image text: {str(e)}")

# ============ QUIZ ROUTES ============

@api_router.post("/quiz/upload")
async def upload_file(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    # Save file temporarily
    temp_path = f"/tmp/{uuid.uuid4().hex}_{file.filename}"
    content = await file.read()
    
    with open(temp_path, "wb") as f:
        f.write(content)
    
    try:
        # Extract based on file type
        filename_lower = file.filename.lower()
        
        if filename_lower.endswith('.pdf'):
            extracted_text = await extract_text_from_pdf(content)
        elif filename_lower.endswith('.docx'):
            extracted_text = await extract_text_from_docx(content)
        elif filename_lower.endswith(('.txt', '.md')):
            extracted_text = content.decode('utf-8')
        elif filename_lower.endswith(('.jpg', '.jpeg', '.png')):
            extracted_text = await extract_text_from_image(temp_path)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF, DOCX, TXT, or images.")
        
        if not extracted_text or len(extracted_text) < 50:
            raise HTTPException(status_code=400, detail="Could not extract enough content from file. Please try another file.")
        
        # Clean up
        os.remove(temp_path)
        
        return {"extracted_content": extracted_text, "filename": file.filename}
    
    except HTTPException:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise
    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")

@api_router.post("/quiz/generate")
async def generate_quiz(req: QuizGenerateRequest, user: User = Depends(get_current_user)):
    # Check limits
    if user.plan == "FREE":
        if user.quiz_count >= 2:
            raise HTTPException(
                status_code=403,
                detail="You have reached your free limit of 2 quizzes (10 questions each). Please purchase a subscription to generate unlimited quizzes."
            )
        if req.num_questions > 10:
            raise HTTPException(
                status_code=403,
                detail="Free users can generate maximum 10 questions per quiz. Please upgrade to Paid plan for unlimited questions."
            )
    
    # Generate quiz using OpenAI GPT-5.2
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"quiz_{uuid.uuid4().hex[:8]}",
            system_message=f"""You are an expert quiz generator. Generate high-quality quiz questions strictly from the provided content.

RULES:
- Generate EXACTLY {req.num_questions} questions
- Question type: {req.question_type}
- Difficulty: {req.difficulty}
- ALL questions must be based ONLY on the provided content
- No hallucinations or external knowledge
- No repetition

For Objective questions:
- Provide exactly 4 options (A, B, C, D)
- Mark the correct answer
- Each question must have a Learning Objective (Definition/Concept/Application/Analysis)

For Subjective questions:
- Clearly label as Short Answer or Long Answer
- Provide expected answer
- Include Learning Objective

Explanations: {"Include 1-2 line explanation" if req.with_explanation else "No explanations needed"}

Return valid JSON with this structure:
{{
  "questions": [
    {{
      "question": "Question text",
      "learning_objective": "...",
      "type": "objective" or "subjective",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],  // only for objective
      "correct_answer": "A" or "Expected answer text",
      "explanation": "..."  // only if with_explanation is true
    }}
  ]
}}"""
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(
            text=f"Content to generate quiz from:\n\n{req.extracted_content}\n\nGenerate {req.num_questions} {req.question_type} questions at {req.difficulty} difficulty level."
        )
        
        response = await chat.send_message(message)
        
        # Parse response
        try:
            # Try to extract JSON from response
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0].strip()
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0].strip()
            else:
                json_str = response.strip()
            
            quiz_data = json.loads(json_str)
            questions = quiz_data.get("questions", [])
        except:
            raise HTTPException(status_code=500, detail="Failed to parse quiz response. Please try again.")
        
        if not questions:
            raise HTTPException(status_code=500, detail="No questions generated. Please try again.")
        
        # Create quiz
        quiz_id = f"quiz_{uuid.uuid4().hex[:12]}"
        quiz = Quiz(
            quiz_id=quiz_id,
            user_id=user.user_id,
            title=req.title,
            questions=questions,
            settings={
                "purpose": req.purpose,
                "question_type": req.question_type,
                "num_questions": req.num_questions,
                "difficulty": req.difficulty,
                "with_explanation": req.with_explanation,
                "quiz_mode": req.quiz_mode
            },
            created_at=datetime.now(timezone.utc)
        )
        
        quiz_dict = quiz.model_dump()
        quiz_dict['created_at'] = quiz_dict['created_at'].isoformat()
        await db.quizzes.insert_one(quiz_dict)
        
        # Update user quiz count
        await db.users.update_one(
            {"user_id": user.user_id},
            {"$inc": {"quiz_count": 1}}
        )
        
        return {"quiz": quiz.model_dump(), "message": "Quiz generated successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Quiz generation failed: {str(e)}")

@api_router.get("/quiz/list")
async def list_quizzes(user: User = Depends(get_current_user)):
    quizzes = await db.quizzes.find({"user_id": user.user_id}, {"_id": 0}).to_list(1000)
    for quiz in quizzes:
        if isinstance(quiz['created_at'], str):
            quiz['created_at'] = datetime.fromisoformat(quiz['created_at'])
    return {"quizzes": quizzes}

@api_router.get("/quiz/{quiz_id}")
async def get_quiz(quiz_id: str, user: User = Depends(get_current_user)):
    quiz = await db.quizzes.find_one({"quiz_id": quiz_id, "user_id": user.user_id}, {"_id": 0})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return quiz

@api_router.delete("/quiz/{quiz_id}")
async def delete_quiz(quiz_id: str, user: User = Depends(get_current_user)):
    result = await db.quizzes.delete_one({"quiz_id": quiz_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Quiz not found")
    
    # Decrement quiz count
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$inc": {"quiz_count": -1}}
    )
    
    return {"message": "Quiz deleted successfully"}

# ============ PAYMENT ROUTES ============

@api_router.post("/payment/request")
async def submit_payment_proof(req: PaymentProofRequest, user: User = Depends(get_current_user)):
    if not req.upi_transaction_id and not req.screenshot_url:
        raise HTTPException(status_code=400, detail="Please provide UPI Transaction ID or Screenshot")
    
    payment_id = f"payment_{uuid.uuid4().hex[:12]}"
    payment = PaymentRequest(
        payment_id=payment_id,
        user_id=user.user_id,
        upi_transaction_id=req.upi_transaction_id,
        screenshot_url=req.screenshot_url,
        status="PENDING",
        created_at=datetime.now(timezone.utc)
    )
    
    payment_dict = payment.model_dump()
    payment_dict['created_at'] = payment_dict['created_at'].isoformat()
    await db.payment_requests.insert_one(payment_dict)
    
    # Update user plan to PAYMENT_PENDING
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"plan": "PAYMENT_PENDING"}}
    )
    
    return {"message": "Payment proof submitted. We will verify and activate your plan within 24 hours.", "payment_id": payment_id}

@api_router.get("/payment/status")
async def get_payment_status(user: User = Depends(get_current_user)):
    payment = await db.payment_requests.find_one(
        {"user_id": user.user_id},
        {"_id": 0},
        sort=[("created_at", -1)]
    )
    return {"payment": payment, "plan": user.plan}

# ============ ADMIN ROUTES ============

@api_router.get("/admin/payments")
async def list_pending_payments(user: User = Depends(get_current_user)):
    # Simple admin check - in production use proper role-based auth
    if user.email not in ["admin@quizbot.com", "test@admin.com"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    payments = await db.payment_requests.find({"status": "PENDING"}, {"_id": 0}).to_list(1000)
    return {"payments": payments}

@api_router.post("/admin/payments/{payment_id}/verify")
async def verify_payment(payment_id: str, status: str, user: User = Depends(get_current_user)):
    if user.email not in ["admin@quizbot.com", "test@admin.com"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    if status not in ["APPROVED", "REJECTED"]:
        raise HTTPException(status_code=400, detail="Status must be APPROVED or REJECTED")
    
    payment = await db.payment_requests.find_one({"payment_id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    # Update payment status
    await db.payment_requests.update_one(
        {"payment_id": payment_id},
        {"$set": {"status": status}}
    )
    
    # Update user plan
    new_plan = "PAID" if status == "APPROVED" else "FREE"
    await db.users.update_one(
        {"user_id": payment["user_id"]},
        {"$set": {"plan": new_plan}}
    )
    
    return {"message": f"Payment {status.lower()}"}

# ============ ROOT ROUTE ============

@api_router.get("/")
async def root():
    return {"message": "QuizBot API - Ready to generate quizzes!"}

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