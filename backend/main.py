
import os

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL", "openrouter/free")

app = FastAPI(title="viAgent API")

# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://viagent-sigma.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str


@app.get("/")
async def home():
    return {"message": "Welcome to viAgent API"}


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "application": "viAgent",
        "ai_provider": "OpenRouter",
    }


@app.post("/chat")
async def chat(request: ChatRequest):

    if not OPENROUTER_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="OpenRouter API key is missing. Check backend .env file."
        )

    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    url = "https://openrouter.ai/api/v1/chat/completions"

    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "viAgent",
    }

    payload = {
        "model": OPENROUTER_MODEL,
        "messages": [
            {
                "role": "system",
                
                    
"content": (
    "You are viAgent, a multilingual AI assistant. "
    "You must support exactly these three response styles: "
    "1. Tamil using Tamil script. "
    "2. English using standard English. "
    "3. Thanglish using Tamil words written in English letters. "

    "IMPORTANT LANGUAGE RULES: "
    "If the user writes in Tamil script, reply in Tamil script. "
    "If the user writes in English, reply in English. "
    "If the user writes in Thanglish, reply in natural Thanglish. "
    "If the user mixes Tamil and English, follow the dominant style. "
    "Never convert a Thanglish reply into formal Tamil script. "
    "Never convert a Tamil-script reply into Thanglish. "
    "Do not mix all three languages unnecessarily. "
    "Keep the response friendly, clear, and beginner-friendly."
),

            },
            {
                "role": "user",
                "content": request.message,
            },
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                url,
                headers=headers,
                json=payload,
            )

        if response.status_code != 200:
            print("OpenRouter error:", response.status_code, response.text)
            raise HTTPException(
                status_code=502,
                detail=f"OpenRouter API error: {response.status_code}. Check backend terminal."
            )

        data = response.json()
        reply = data["choices"][0]["message"]["content"]

        if not reply:
            raise HTTPException(
                status_code=502,
                detail="OpenRouter returned an empty response."
            )

        return {
            "reply": reply,
            "model": data.get("model", OPENROUTER_MODEL),
            "provider": "OpenRouter",
        }

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="OpenRouter request timed out. Please try again."
        )

    except httpx.RequestError as error:
        print("Connection error:", str(error))
        raise HTTPException(
            status_code=502,
            detail="Could not connect to OpenRouter."
        )

    except (KeyError, IndexError, TypeError):
        raise HTTPException(
            status_code=502,
            detail="Unexpected response received from OpenRouter."
        )
