"""
Quick test script to verify chatbot is working with the new FAQ knowledge base
"""
import requests
import json

API_BASE = 'http://localhost:8000'

# Test questions
test_questions = [
    "What documents are required for home loan?",
    "Why do I need to upload income certificate?",
    "What is DTI ratio?",
    "What are the interest rates?",
    "How do I track my application?"
]

print("=" * 80)
print("CHATBOT KNOWLEDGE BASE TEST")
print("=" * 80)
print()

# Test each question
for i, question in enumerate(test_questions, 1):
    print(f"\n{i}. Testing: {question}")
    print("-" * 80)
    
    try:
        response = requests.get(f"{API_BASE}/ask", params={"query": question}, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            answer = data.get('answer', 'No answer received')
            
            # Check if it's the default "I don't know" response
            if "I don't know based on the document" in answer:
                print("❌ FAILED: Chatbot doesn't have knowledge")
                print(f"   Answer: {answer}")
            else:
                print("✅ SUCCESS: Chatbot provided an answer")
                print(f"   Answer: {answer[:200]}..." if len(answer) > 200 else f"   Answer: {answer}")
        else:
            print(f"❌ ERROR: HTTP {response.status_code}")
            print(f"   Response: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("❌ ERROR: Cannot connect to backend")
        print("   Make sure the backend is running on http://localhost:8000")
        break
    except Exception as e:
        print(f"❌ ERROR: {str(e)}")

print()
print("=" * 80)
print("TEST COMPLETE")
print("=" * 80)
print()
print("If you see ❌ FAILED messages, run 'reload_faq.bat' to reload the knowledge base")
print()
