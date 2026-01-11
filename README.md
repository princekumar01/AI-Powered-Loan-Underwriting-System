# 🏦 Loan Underwriting System

An AI-powered loan underwriting application that automates document processing, validation, and decision-making for loan applications.

## ✨ Features

### Customer Portal
- 💰 **Loan Calculator** - Calculate maximum eligible loan amount with AI insights
- 📝 **Online Application** - Submit loan applications with required documents
- 📊 **Application Tracking** - Monitor application status in real-time
- 🤝 **Counter-Offer Management** - Accept or reject alternative loan offers
- 🤖 **AI Chatbot** - Get instant answers about loans, documents, and application process

### Admin/Underwriter Portal
- 📋 **Application Dashboard** - View and manage all loan applications
- 🤖 **AI Document Extraction** - Automatic data extraction from uploaded documents
- ✅ **Document Validation** - Verify consistency across all documents
- 💬 **AI Draft Messages** - Generate professional communication emails
- 🎯 **Counter-Offer Calculator** - AI-powered alternative loan suggestions
- ✔️ **Approve/Reject** - Make final decisions on applications

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- Web browser (Chrome, Firefox, Edge, or Safari)

### Installation

1. **Install Dependencies**
   ```bash
   pip install -r backend/requirements.txt
   ```

2. **Configure API Keys**
   
   Edit the `.env` file in the project root:
   ```
   GROQ_API_KEY=your_groq_api_key_here
   LLM_PROVIDER=groq
   ```
   
   Get a free API key from [Groq Console](https://console.groq.com/)

3. **Start the Application**
   ```bash
   # Quick start (recommended)
   .\restart_backend_fresh.bat
   
   # Then open frontend/index.html in your browser
   ```

### Access the Application

- **Backend API:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs
- **Frontend:** Open `frontend/index.html` in your browser

## 📖 Documentation

For detailed setup instructions, troubleshooting, and usage guide, see:
- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Complete installation and configuration guide
- **[QUICK_START_CHATBOT.md](QUICK_START_CHATBOT.md)** - Chatbot setup and usage guide
- **[CHATBOT_UPDATE.md](CHATBOT_UPDATE.md)** - Technical details about chatbot knowledge base

## 🛠️ Technology Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - Database ORM
- **SQLite** - Lightweight database
- **Groq/Gemini** - AI/LLM integration
- **PyPDF2** - PDF document processing

### Frontend
- **HTML/CSS/JavaScript** - Pure vanilla frontend
- **Fetch API** - Backend communication

## 📁 Project Structure

```
loan-underwriting/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application
│   │   ├── models.py            # Database models
│   │   ├── llm_client.py        # AI integration
│   │   └── loan_calculator.py   # Loan calculations
│   └── requirements.txt         # Python dependencies
├── frontend/
│   ├── index.html              # Main UI
│   └── app.js                  # Frontend logic
├── data/
│   └── extraction.db           # SQLite database (auto-created)
├── .env                        # API keys (create this)
├── restart_backend_fresh.bat   # Quick start script
└── SETUP_GUIDE.md             # Detailed setup guide
```

## 🔧 Development

### Start Backend Manually
```bash
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Reset Database
```bash
del data\extraction.db
.\restart_backend_fresh.bat
```

### Reload Chatbot Knowledge Base
```bash
.\reload_faq.bat
```

### Test Chatbot
```bash
python test_chatbot.py
```

### View API Documentation
Navigate to http://localhost:8000/docs for interactive API documentation

## 🐛 Troubleshooting

### Backend won't start
```bash
taskkill /F /IM python.exe
.\restart_backend_fresh.bat
```

### Port 8000 already in use
```bash
netstat -ano | findstr :8000
# Kill the process using that port
```

### Module not found errors
```bash
pip install --upgrade -r backend/requirements.txt
```

For more troubleshooting tips, see [SETUP_GUIDE.md](SETUP_GUIDE.md#troubleshooting)

## 📊 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/applications` | GET | List all applications |
| `/applications` | POST | Create new application |
| `/applications/{id}` | GET | Get application details |
| `/applications/{id}/upload` | POST | Upload documents |
| `/applications/{id}/validate` | GET | Validate documents |
| `/applications/{id}/approve` | POST | Approve application |
| `/applications/{id}/reject` | POST | Reject application |
| `/calculate-max-loan` | POST | Calculate max loan amount |
| `/ask` | GET | Ask chatbot a question |

Full API documentation: http://localhost:8000/docs

## 🔐 Security Notes

- Never commit `.env` file to version control
- Keep API keys confidential
- Use HTTPS in production
- This setup is for development only

## 📝 License

This project is for educational and demonstration purposes.

## 🆘 Support

For issues or questions:
1. Check [SETUP_GUIDE.md](SETUP_GUIDE.md)
2. Review backend logs in terminal
3. Check browser console (F12) for frontend errors

---

**Version:** 1.0.0  
**Last Updated:** December 2025
