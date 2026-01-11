# backend/app/gliner_extractor.py
from gliner import GLiNER
import logging

logger = logging.getLogger(__name__)

# Entity labels for different document types - EXACT requirements
ENTITY_LABELS = {
    "identity_proof": [
        # Aadhaar & PAN: name, date of birth
        "person name", "full name", "name",
        "date of birth", "dob", "birth date",
        "pan number", "aadhaar number", "aadhar number"
    ],
    "bank_statement": [
        # Bank: bank name, IFSC, branch, account number, monthly salary credits
        "bank name", "bank",
        "ifsc code", "ifsc",
        "branch name", "branch", "branch address",
        "account number", "account no", "acc no",
        "account holder name", "account holder",
        "salary", "salary credit", "salary amount", "credit amount",
        "transaction date", "date", "transaction month",
        "opening balance", "closing balance"
    ],
    "income_proof": [
        "person name", "employee name",
        "employer name", "company name",
        "salary amount", "gross salary", "net salary",
        "date", "month", "pay period"
    ],
    "property_document": [
        "property address", "owner name", "buyer name",
        "property value", "survey number", "plot area", "date"
    ],
    "it_returns": [
        "person name", "pan number", "assessment year",
        "total income", "tax paid", "date"
    ],
    "address_proof": [
        "person name", "address", "date", "document number"
    ]
}

class GLiNERExtractor:
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance
    
    def __init__(self):
        if self._initialized:
            return
        
        print("\n" + "="*80)
        print("🔄 LOADING GLiNER MODEL")
        print("Model: urchade/gliner_medium-v2.1")
        print("This may take 1-2 minutes on first run (downloading ~400MB)")
        print("="*80)
        
        try:
            self.model = GLiNER.from_pretrained("urchade/gliner_medium-v2.1")
            print("✅ GLiNER model loaded successfully!")
            print("="*80 + "\n")
            logger.info("GLiNER model loaded successfully")
        except Exception as e:
            print(f"❌ FAILED to load GLiNER model: {e}")
            print("="*80 + "\n")
            logger.error(f"Failed to load GLiNER model: {e}")
            import traceback
            traceback.print_exc()
            self.model = None
        
        self._initialized = True
    
    def extract_entities(self, text: str, doc_type: str):
        """Extract entities from text based on document type"""
        if not self.model:
            logger.warning("GLiNER model not loaded, returning empty entities")
            return []
        
        # Get labels for document type
        labels = ENTITY_LABELS.get(doc_type, ENTITY_LABELS["identity_proof"])
        
        try:
            # Extract entities
            entities = self.model.predict_entities(text, labels, threshold=0.5)
            
            # Format entities
            formatted_entities = []
            for entity in entities:
                formatted_entities.append({
                    "text": entity["text"],
                    "label": entity["label"],
                    "score": entity["score"]
                })
            
            logger.info(f"GLiNER extracted {len(formatted_entities)} entities for {doc_type}")
            return formatted_entities
            
        except Exception as e:
            logger.error(f"GLiNER extraction failed: {e}")
            return []
    
    def format_entities_for_llm(self, entities: list) -> str:
        """Format entities into a readable string for LLM"""
        if not entities:
            return "No entities extracted"
        
        formatted = []
        for entity in entities:
            formatted.append(f"- {entity['label']}: {entity['text']} (confidence: {entity['score']:.2f})")
        
        return "\n".join(formatted)

# Global instance
gliner_extractor = GLiNERExtractor()
