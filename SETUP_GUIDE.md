# 🚀 Loan Underwriting System - Complete Setup Guide

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation Steps](#installation-steps)
3. [Configuration](#configuration)
4. [Running the Application](#running-the-application)
5. [Troubleshooting](#troubleshooting)

---

## 🔧 Prerequisites

### Required Software:
- **Python 3.8 or higher** - [Download Python](https://www.python.org/downloads/)
- **Web Browser** - Chrome, Firefox, Edge, or Safari
- **Text Editor** (optional) - VS Code, Notepad++, etc.

### Check if Python is installed:
```bash
python --version
# or
py --version
```

---

## 📥 Installation Steps

### Step 1: Install Python Dependencies

Open Command Prompt or PowerShell in the project directory and run:

```bash
# Navigate to the project directory
cd "C:\Users\Sakshi\Desktop\loan underwriting 2711 (2)\loan underwriting"

# Install all required packages
pip install -r backend/requirements.txt
```

**Required packages include:**
- fastapi
- uvicorn
- sqlalchemy
- python-dotenv
- pypdf2
- groq
- google-generativeai
- python-multipart

### Step 2: Set Up API Keys

The application uses AI services that require API keys. You have two options:

#### Option A: Use Groq (Recommended - Free)
1. Get a free API key from [Groq Console](https://console.groq.com/)
2. Open `.env` file in the project root
3. Add your key:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   LLM_PROVIDER=groq
   ```

#### Option B: Use Google Gemini
1. Get an API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Open `.env` file in the project root
3. Add your key:
   ```
   GEMINI_API_KEY=your_gemini_api_key_here
   LLM_PROVIDER=gemini
   ```

**Note:** The `.env` file should already exist. If not, create it in the project root directory.

---

## ⚙️ Configuration

### Database Setup
The application uses SQLite database which is created automatically on first run.

**Database location:** `data/extraction.db`

**No manual setup required** - the database will be created automatically when you start the backend.

### Frontend Configuration
The frontend is already configured to connect to `http://localhost:8000`.

**No changes needed** unless you want to use a different port.

---

## 🏃 Running the Application

### Method 1: Quick Start (Recommended)

**Double-click the batch file:**
```
restart_backend_fresh.bat
```

This will:
- Stop any running Python processes
- Delete old database (fresh start)
- Start the backend server
- Create a new database

**Then open the frontend:**
- Double-click `frontend/index.html`
- Or navigate to it in your browser

### Method 2: Manual Start

#### Start Backend:
```bash
# Open Command Prompt/PowerShell in project directory
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8006 --reload
```

**Expected output:**
```
INFO: Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO: Started reloader process using WatchFiles
INFO: Database tables created successfully
INFO: Application startup complete
```

#### Open Frontend:
```bash
# Open in default browser
Start-Process "frontend/index.html"

# Or manually open the file:
# frontend/index.html
```

---

## 🌐 Accessing the Application

### Backend API:
- **Base URL:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs (Interactive Swagger UI)
- **Alternative Docs:** http://localhost:8000/redoc

### Frontend:
- **File Path:** `file:///C:/Users/Sakshi/Desktop/loan underwriting 2711 (2)/loan underwriting/frontend/index.html`
- **Or:** Double-click `frontend/index.html`

---

## 🎯 Using the Application

### Customer Portal:
1. Click **"Customer"** on the landing page
2. Choose an option:
   - **Calculate Max Loan** - Find out how much you can borrow
   - **Apply for New Loan** - Submit a loan application
   - **Track Application** - Check your application status

### Admin/Underwriter Portal:
1. Click **"Underwriter (Admin)"** on the landing page
2. View all applications
3. Click on any application to:
   - View details and uploaded documents
   - Validate document consistency
   - Generate AI draft messages
   - Calculate counter-offers
   - Approve or reject applications

---

## 🔍 Troubleshooting

### Problem: Backend won't start

**Solution 1: Kill existing Python processes**
```bash
taskkill /F /IM python.exe
```

**Solution 2: Delete database and restart**
```bash
del data\extraction.db
.\restart_backend_fresh.bat
```

**Solution 3: Check if port 8000 is in use**
```bash
netstat -ano | findstr :8000
# If something is using port 8000, kill that process or use a different port
```

### Problem: "Module not found" error

**Solution: Reinstall dependencies**
```bash
pip install --upgrade -r backend/requirements.txt
```

### Problem: Frontend can't connect to backend

**Check:**
1. Backend is running: `curl http://localhost:8000/applications`
2. Check browser console for errors (F12)
3. Verify `API_BASE` in `frontend/app.js` is set to `http://localhost:8000`

### Problem: Database errors

**Solution: Reset database**
```bash
# Stop backend (Ctrl+C)
del data\extraction.db
# Restart backend
.\restart_backend_fresh.bat
```

### Problem: API key errors

**Check:**
1. `.env` file exists in project root
2. API key is correctly set (no extra spaces)
3. `LLM_PROVIDER` matches your API key (groq or gemini)

**Test API key:**
```bash
curl http://localhost:8000/test-llm
```

---

## 📁 Project Structure

```
loan underwriting/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application
│   │   ├── models.py            # Database models
│   │   ├── schemas.py           # Pydantic schemas
│   │   ├── llm_client.py        # AI integration
│   │   ├── loan_calculator.py   # Loan calculations
│   │   └── ...
│   └── requirements.txt         # Python dependencies
├── frontend/
│   ├── index.html              # Main HTML file
│   └── app.js                  # Frontend JavaScript
├── data/
│   └── extraction.db           # SQLite database (auto-created)
├── .env                        # API keys configuration
├── restart_backend_fresh.bat   # Quick start script
└── SETUP_GUIDE.md             # This file
```

---

## 🔐 Security Notes

1. **Never commit `.env` file** to version control
2. **Keep API keys secret** - don't share them
3. **Use HTTPS in production** - this setup is for development only
4. **Change default ports** if deploying to production

---

## 📊 Features

### Customer Features:
- ✅ Loan calculator with AI insights
- ✅ Online loan application
- ✅ Document upload (PDF)
- ✅ Application tracking
- ✅ Counter-offer acceptance/rejection

### Admin Features:
- ✅ Application dashboard
- ✅ Document validation
- ✅ AI-powered document extraction
- ✅ AI draft message generation
- ✅ Counter-offer calculation
- ✅ Approve/reject applications
- ✅ Email management

### AI Features:
- ✅ Automatic document data extraction
- ✅ Loan eligibility calculation
- ✅ Counter-offer suggestions
- ✅ Draft email generation
- ✅ Document consistency validation

---

## 🆘 Getting Help

### Check Logs:
Backend logs are displayed in the terminal where you started the server.

### Test API:
```bash
# Test if backend is running
curl http://localhost:8000/applications

# Test LLM integration
curl http://localhost:8000/test-llm
```

### Common Commands:
```bash
# Stop backend
Ctrl+C (in the terminal running the backend)

# Restart backend
.\restart_backend_fresh.bat

# Check Python version
python --version

# List installed packages
pip list

# Update a package
pip install --upgrade package_name
```

---

## ✅ Verification Checklist

Before using the application, verify:

- [ ] Python 3.8+ is installed
- [ ] All dependencies are installed (`pip install -r backend/requirements.txt`)
- [ ] `.env` file exists with valid API keys
- [ ] Backend starts without errors
- [ ] Can access http://localhost:8000/docs
- [ ] Frontend opens in browser
- [ ] Can create a test application

---

## 🎉 Success!

If you can:
1. ✅ Start the backend without errors
2. ✅ Open the frontend in your browser
3. ✅ See the landing page with "Customer" and "Underwriter" options
4. ✅ Create a test application

**Then your setup is complete!** 🚀

---

## 📞 Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review backend logs in the terminal
3. Check browser console (F12) for frontend errors
4. Verify all prerequisites are met

---

**Last Updated:** December 2025
**Version:** 1.0.0
