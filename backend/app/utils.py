import os
import uuid
from pathlib import Path
from pdfminer.high_level import extract_text
from typing import Optional

# Optional thumbnail generation imports
try:
    from pdf2image import convert_from_path
    from PIL import Image
    PDF2IMAGE_AVAILABLE = True
except Exception:
    PDF2IMAGE_AVAILABLE = False

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./data/uploads"))
THUMB_DIR = UPLOAD_DIR / "thumbnails"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
THUMB_DIR.mkdir(parents=True, exist_ok=True)


def save_upload_file(upload_file) -> str:
    ext = Path(upload_file.filename).suffix or ".pdf"
    file_id = uuid.uuid4().hex
    dest = UPLOAD_DIR / f"{file_id}{ext}"
    with open(dest, "wb") as f:
        f.write(upload_file.file.read())
    return str(dest)


def extract_text_from_pdf(path: str) -> str:
    text = extract_text(path)
    if not text or len(text.strip()) < 20:
        return ""  # treat as scanned/no text
    return text


def generate_thumbnail(path: str, max_width: int = 400) -> Optional[str]:
    """
    Generate a PNG thumbnail for the given file path.
    - For PDFs: render the first page to PNG (requires poppler and pdf2image).
    - For images: resize using Pillow.
    Returns the thumbnail path or None on failure / if not supported.
    """
    try:
        p = Path(path)
        if not p.exists():
            return None

        thumb_name = f"{p.stem}.png"
        thumb_path = THUMB_DIR / thumb_name

        # If thumbnail already exists, return it
        if thumb_path.exists():
            return str(thumb_path)

        # PDFs
        if p.suffix.lower() == ".pdf":
            if not PDF2IMAGE_AVAILABLE:
                return None
            try:
                images = convert_from_path(str(p), first_page=1, last_page=1, fmt='png')
                if images and len(images) > 0:
                    img = images[0]
                    img.thumbnail((max_width, max_width * 2))
                    img.save(str(thumb_path), format='PNG')
                    return str(thumb_path)
                return None
            except Exception:
                return None

        # Images
        if p.suffix.lower() in ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp']:
            if not PDF2IMAGE_AVAILABLE:
                # PIL still required; check if available
                try:
                    from PIL import Image as PilImage
                except Exception:
                    return None
            else:
                PilImage = Image

            try:
                with PilImage.open(str(p)) as im:
                    im.thumbnail((max_width, max_width * 2))
                    im.save(str(thumb_path), format='PNG')
                    return str(thumb_path)
            except Exception:
                return None

        return None
    except Exception:
        return None


def mask_adhar_number(adhar_number: str) -> str:
    """
    Mask the first 8 digits of Aadhaar number, keeping last 4 visible.
    Example: 'XXXX-XXXX-1234'
    
    Assumes input is a string of 12 digits, possibly with spaces or dashes.
    """
    # Remove spaces and dashes if any
    digits = adhar_number.replace(' ', '').replace('-', '')
    if len(digits) != 12 or not digits.isdigit():
        # Return as is if format is unexpected
        return adhar_number

    # Mask first 8 digits, show last 4
    masked = 'XXXX-XXXX-' + digits[-4:]
    return masked


def mask_account_number(account_number: str) -> str:
    """
    Mask bank account number, keeping only last 4 digits visible.
    Masks all digits except last 4 with 'X', adds '-' after every 4 characters.
    Example: 'XXXX-XXXX-1234' for 12 digit account
            'XXXX-XXXX-XXXX-5678' for 16 digit account
    
    Works with account numbers of varying lengths.
    """
    # Remove spaces, dashes, and any non-digit characters
    digits = ''.join(filter(str.isdigit, str(account_number)))
    
    if len(digits) < 4:
        # If less than 4 digits, return as is
        return account_number
    
    # Calculate how many digits to mask
    num_to_mask = len(digits) - 4
    last_four = digits[-4:]
    
    # Create masked portion with X's
    masked_portion = 'X' * num_to_mask
    
    # Combine masked portion with last 4 digits
    full_masked = masked_portion + last_four
    
    # Add dashes after every 4 characters
    formatted = '-'.join([full_masked[i:i+4] for i in range(0, len(full_masked), 4)])
    
    return formatted
