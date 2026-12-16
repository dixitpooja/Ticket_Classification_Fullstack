"""Shared text preparation for training and inference."""
import re
import unicodedata

def normalize(subject: str, description: str) -> str:
    text = unicodedata.normalize("NFKC", f"{subject} {description}").lower()
    # Remove possible label-token injection; fastText treats __label__ as reserved.
    text = text.replace("__label__", "")
    text = re.sub(r"[^\w\s'-]", " ", text)
    return " ".join(text.split())
