# app/llm_client.py
"""
LLM client abstraction. Currently supports a Gemini HTTP adapter.
It expects two env vars:
- GEMINI_API_URL  -> the full HTTP URL to POST generation requests
- GEMINI_API_KEY  -> API key/token to use in Authorization header

The request/response shapes may vary by provider. This adapter expects
the provider to accept a JSON payload with a `prompt` field and return
a textual completion in a JSON field we try to read. If your provider
has a different schema, set GEMINI_API_URL to a proxy endpoint that
translates requests, or adapt this module.
"""

import os
import json
import requests
from typing import Dict
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file (override system env vars)
env_path = Path(__file__).parent.parent.parent / '.env'
load_dotenv(dotenv_path=env_path, override=True)

GEMINI_API_URL = os.getenv("GEMINI_API_URL", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

def _request_gemini(prompt: str, max_output_tokens: int = 512, temperature: float = 0.0) -> str:
    """
    Send a POST to GEMINI_API_URL with Authorization header.
    The body shape here is intentionally generic: {"prompt": "...", "max_tokens": N}
    Adjust headers/body to match your Gemini hosting provider if needed.
    """
    if not GEMINI_API_URL or not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_URL and GEMINI_API_KEY must be set to use the Gemini adapter.")

    headers = {
        "Authorization": f"Bearer {GEMINI_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "prompt": prompt,
        "max_output_tokens": max_output_tokens,
        "temperature": temperature,
    }

    resp = requests.post(GEMINI_API_URL, headers=headers, json=payload, timeout=120)
    if resp.status_code // 100 != 2:
        raise RuntimeError(f"Gemini request failed: {resp.status_code} {resp.text}")

    data = resp.json()

    # Provider responses vary. Try common fields. Prefer "text", "output", or fallback to json string.
    # Example shapes:
    #  - {"output": "...."}
    #  - {"text": "..."}
    #  - {"candidates": [{"output":"..."}]}
    text = None
    if isinstance(data, dict):
        if "output" in data and isinstance(data["output"], str):
            text = data["output"]
        elif "text" in data and isinstance(data["text"], str):
            text = data["text"]
        elif "candidates" in data and isinstance(data["candidates"], list) and len(data["candidates"])>0:
            cand = data["candidates"][0]
            # candidate may be dict with "output" or "content"
            if isinstance(cand, dict):
                text = cand.get("output") or cand.get("content") or cand.get("text")
            elif isinstance(cand, str):
                text = cand
        elif "choices" in data and isinstance(data["choices"], list) and len(data["choices"])>0:
            c0 = data["choices"][0]
            if isinstance(c0, str):
                text = c0
            elif isinstance(c0, dict):
                text = c0.get("text") or c0.get("message") or c0.get("output")
    if text is None:
        # fallback: stringify whole response
        text = json.dumps(data)
    return text

def call_llm(prompt: str, max_output_tokens: int = 512, temperature: float = 0.0) -> str:
    """
    Main exported function. For now routes to Gemini adapter.
    """
    return _request_gemini(prompt, max_output_tokens=max_output_tokens, temperature=temperature)


class LLMClient:
    """
    LLM Client wrapper for document extraction.
    Supports Groq and Gemini APIs with fallback to mock extraction.
    """
    
    def __init__(self):
        self.groq_api_key = os.getenv("GROQ_API_KEY", "")
        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
        self.provider = os.getenv("LLM_PROVIDER", "groq").lower()
        
    def extract_structured_data(self, prompt: str) -> Dict:
        """
        Extract structured data from document text using LLM.
        Returns a dictionary with extracted fields.
        """
        try:
            if self.provider == "groq" and self.groq_api_key:
                print(f"Using Groq API for extraction with key: {self.groq_api_key[:20]}...")
                return self._extract_with_groq(prompt)
            elif self.provider == "gemini" and self.gemini_api_key:
                print(f"Using Gemini API for extraction with key: {self.gemini_api_key[:20]}...")
                return self._extract_with_gemini(prompt)
            else:
                print(f"No API keys available. Provider: {self.provider}, Groq key: {bool(self.groq_api_key)}, Gemini key: {bool(self.gemini_api_key)}")
                # Fallback to mock extraction if no API keys
                return self._mock_extraction(prompt)
        except Exception as e:
            print(f"LLM extraction error: {str(e)}")
            import traceback
            traceback.print_exc()
            return self._mock_extraction(prompt)
    
    def _extract_with_groq(self, prompt: str) -> Dict:
        """Extract using Groq API"""
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.groq_api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": "llama-3.3-70b-versatile",
            "messages": [
                {"role": "system", "content": "You are a document extraction assistant. Extract structured data from documents and return valid JSON only."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.1,
            "max_tokens": 1024
        }
        
        response = requests.post(url, headers=headers, json=payload, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        
        # Try to parse JSON from response
        try:
            # Remove markdown code blocks if present
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0].strip()
            elif "```" in content:
                content = content.split("```")[1].split("```")[0].strip()
            
            extracted = json.loads(content)
            extracted["confidence"] = 0.9
            extracted["extraction_method"] = "groq_llm"
            return extracted
        except json.JSONDecodeError:
            return {
                "raw_text": content,
                "confidence": 0.5,
                "extraction_method": "groq_llm_raw",
                "note": "Could not parse as JSON"
            }
    
    def _extract_with_gemini(self, prompt: str) -> Dict:
        """Extract using Gemini API"""
        # Updated to use gemini-2.0-flash model (available with new API key)
        url = f"https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key={self.gemini_api_key}"
        
        payload = {
            "contents": [{
                "parts": [{
                    "text": prompt
                }]
            }],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 1024
            }
        }
        
        response = requests.post(url, json=payload, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        content = data["candidates"][0]["content"]["parts"][0]["text"]
        
        # Try to parse JSON from response
        try:
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0].strip()
            elif "```" in content:
                content = content.split("```")[1].split("```")[0].strip()
            
            extracted = json.loads(content)
            extracted["confidence"] = 0.9
            extracted["extraction_method"] = "gemini_llm"
            return extracted
        except json.JSONDecodeError:
            return {
                "raw_text": content,
                "confidence": 0.5,
                "extraction_method": "gemini_llm_raw",
                "note": "Could not parse as JSON"
            }
    
    def get_text_response(self, prompt: str) -> str:
        """
        Get a plain text response from LLM (for email generation, etc.)
        """
        try:
            if self.provider == "groq" and self.groq_api_key:
                return self._get_text_with_groq(prompt)
            elif self.provider == "gemini" and self.gemini_api_key:
                return self._get_text_with_gemini(prompt)
            else:
                raise Exception("No LLM API key available")
        except Exception as e:
            print(f"LLM text generation error: {str(e)}")
            raise e
    
    def _get_text_with_groq(self, prompt: str) -> str:
        """Get text response using Groq API"""
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.groq_api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": "llama-3.3-70b-versatile",
            "messages": [
                {"role": "system", "content": "You are a professional email writer. Generate clear, professional emails and messages. Return only the requested content without additional formatting or explanations."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.3,
            "max_tokens": 1024
        }
        
        response = requests.post(url, headers=headers, json=payload, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        return data["choices"][0]["message"]["content"].strip()
    
    def _get_text_with_gemini(self, prompt: str) -> str:
        """Get text response using Gemini API"""
        url = f"https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key={self.gemini_api_key}"
        
        payload = {
            "contents": [{
                "parts": [{
                    "text": prompt
                }]
            }],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 1024
            }
        }
        
        response = requests.post(url, json=payload, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    
    def _mock_extraction(self, prompt: str) -> Dict:
        """
        Fallback mock extraction when no LLM is available.
        Extracts basic information using simple text parsing.
        """
        # Extract document type from prompt
        doc_type = "unknown"
        if "identity" in prompt.lower() or "id proof" in prompt.lower():
            doc_type = "identity_proof"
        elif "bank statement" in prompt.lower():
            doc_type = "bank_statement"
        elif "income" in prompt.lower() or "salary" in prompt.lower():
            doc_type = "income_proof"
        elif "address" in prompt.lower():
            doc_type = "address_proof"
        
        # Simple keyword extraction
        extracted_data = {
            "document_type": doc_type,
            "extraction_method": "rule_based",
            "confidence": 0.6,
            "extracted_fields": {},
            "note": "Extracted using rule-based method (no LLM API key provided)"
        }
        
        # Try to extract common patterns
        text_lower = prompt.lower()
        
        # Extract names (simple pattern)
        if "name:" in text_lower:
            name_start = text_lower.find("name:") + 5
            name_end = text_lower.find("\n", name_start)
            if name_end == -1:
                name_end = name_start + 50
            extracted_data["extracted_fields"]["name"] = prompt[name_start:name_end].strip()
        
        # Extract dates
        import re
        dates = re.findall(r'\d{1,2}[/-]\d{1,2}[/-]\d{2,4}', prompt)
        if dates:
            extracted_data["extracted_fields"]["dates_found"] = dates[:3]
        
        # Extract numbers (amounts, account numbers, etc.)
        numbers = re.findall(r'\d{3,}', prompt)
        if numbers:
            extracted_data["extracted_fields"]["numbers_found"] = numbers[:5]
        
        # Extract email
        emails = re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', prompt)
        if emails:
            extracted_data["extracted_fields"]["email"] = emails[0]
        
        # Extract phone numbers
        phones = re.findall(r'\d{10}|\d{3}[-.\s]\d{3}[-.\s]\d{4}', prompt)
        if phones:
            extracted_data["extracted_fields"]["phone"] = phones[0]
        
        return extracted_data
    
    # TRANSLATION FEATURE: New method to translate text to any language
    def translate_text(self, text: str, target_language: str) -> str:
        """
        Translate text to the target language using LLM.
        
        Args:
            text: The text to translate
            target_language: The target language (e.g., 'Spanish', 'French', 'Hindi')
        
        Returns:
            Translated text
        """
        try:
            # Clean and prepare the text for translation
            text_to_translate = text.strip()
            
            if not text_to_translate:
                raise Exception("No text provided for translation")
            
            # Create a clear, simple prompt for translation
            prompt = f"""You are a professional translator. Translate the following text to {target_language}.

IMPORTANT INSTRUCTIONS:
1. Translate ONLY the text content, maintaining the same meaning and tone
2. Keep the same structure and formatting
3. Do NOT add any explanations, notes, or extra text
4. Return ONLY the translated text

Text to translate:
{text_to_translate}

Translated text in {target_language}:"""
            
            # Try to get translation using available provider with fallback
            translated = None
            last_error = None
            
            # Try primary provider first
            if self.provider == "groq" and self.groq_api_key:
                try:
                    translated = self._translate_with_groq(prompt)
                except Exception as e:
                    last_error = e
                    print(f"Groq translation failed: {str(e)}")
                    # If Groq fails (rate limit, etc.), try Gemini as fallback
                    if self.gemini_api_key:
                        print("Falling back to Gemini API...")
                        try:
                            translated = self._translate_with_gemini(prompt)
                        except Exception as gemini_error:
                            print(f"Gemini fallback also failed: {str(gemini_error)}")
                            raise Exception(f"Both providers failed. Groq: {str(e)}, Gemini: {str(gemini_error)}")
                    else:
                        raise e
            elif self.provider == "gemini" and self.gemini_api_key:
                try:
                    translated = self._translate_with_gemini(prompt)
                except Exception as e:
                    last_error = e
                    print(f"Gemini translation failed: {str(e)}")
                    # If Gemini fails, try Groq as fallback
                    if self.groq_api_key:
                        print("Falling back to Groq API...")
                        try:
                            translated = self._translate_with_groq(prompt)
                        except Exception as groq_error:
                            print(f"Groq fallback also failed: {str(groq_error)}")
                            raise Exception(f"Both providers failed. Gemini: {str(e)}, Groq: {str(groq_error)}")
                    else:
                        raise e
            else:
                raise Exception("No LLM provider available for translation")
            
            if not translated:
                raise Exception(f"Translation failed: {str(last_error) if last_error else 'Unknown error'}")
            
            # Clean up the response
            translated = translated.strip()
            
            # Remove any markdown code blocks if present
            if translated.startswith('```') and translated.endswith('```'):
                lines = translated.split('\n')
                translated = '\n'.join(lines[1:-1]).strip()
            
            return translated
            
        except Exception as e:
            error_msg = str(e)
            print(f"Translation error: {error_msg}")
            import traceback
            traceback.print_exc()
            
            # Provide user-friendly error message for rate limits
            if "429" in error_msg or "Too Many Requests" in error_msg:
                raise Exception("Translation service is temporarily busy. Please wait a moment and try again.")
            elif "Both providers failed" in error_msg:
                raise Exception("Translation service is temporarily unavailable. Please try again in a few moments.")
            else:
                raise Exception(f"Translation failed: {error_msg}")
    
    def _translate_with_groq(self, prompt: str) -> str:
        """Translate using Groq API with retry logic"""
        import time
        
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.groq_api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": "llama-3.3-70b-versatile",
            "messages": [
                {"role": "system", "content": "You are a professional translator. Translate text accurately while maintaining tone and structure. Return only the translated text without any additional commentary."},
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.3,
            "max_tokens": 2048
        }
        
        # Retry logic with exponential backoff for rate limits
        max_retries = 3
        for attempt in range(max_retries):
            try:
                response = requests.post(url, headers=headers, json=payload, timeout=30)
                response.raise_for_status()
                
                data = response.json()
                return data["choices"][0]["message"]["content"].strip()
                
            except requests.exceptions.HTTPError as e:
                if e.response.status_code == 429:  # Rate limit error
                    if attempt < max_retries - 1:
                        wait_time = (2 ** attempt) * 1  # Exponential backoff: 1s, 2s, 4s
                        print(f"Rate limit hit, waiting {wait_time}s before retry {attempt + 1}/{max_retries}...")
                        time.sleep(wait_time)
                        continue
                raise e  # Re-raise if max retries exceeded or other HTTP error
        
        raise Exception("Max retries exceeded for Groq API")
    
    def _translate_with_gemini(self, prompt: str) -> str:
        """Translate using Gemini API with retry logic"""
        import time
        
        url = f"https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key={self.gemini_api_key}"
        
        payload = {
            "contents": [{
                "parts": [{
                    "text": prompt
                }]
            }],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 2048
            }
        }
        
        # Retry logic with exponential backoff for rate limits
        max_retries = 3
        for attempt in range(max_retries):
            try:
                response = requests.post(url, json=payload, timeout=30)
                response.raise_for_status()
                
                data = response.json()
                return data["candidates"][0]["content"]["parts"][0]["text"].strip()
                
            except requests.exceptions.HTTPError as e:
                if e.response.status_code == 429:  # Rate limit error
                    if attempt < max_retries - 1:
                        wait_time = (2 ** attempt) * 1  # Exponential backoff: 1s, 2s, 4s
                        print(f"Rate limit hit, waiting {wait_time}s before retry {attempt + 1}/{max_retries}...")
                        time.sleep(wait_time)
                        continue
                raise e  # Re-raise if max retries exceeded or other HTTP error
        
        raise Exception("Max retries exceeded for Gemini API")
