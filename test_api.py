"""Run after starting the API in a separate terminal."""
import json
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:8000"
with urlopen(BASE + "/health", timeout=10) as response:
    health = json.load(response)
    print("Health:", health)
    assert health["status"] == "ok"

examples = [
    ("VPN problem", "Unable to connect to the company VPN."),
    ("Battery issue", "My laptop battery is not charging."),
    ("Password reset", "I forgot my password and cannot sign in."),
    ("Suspicious email", "I received a phishing email with a suspicious attachment."),
]
for subject, description in examples:
    payload = json.dumps({"subject": subject, "description": description}).encode()
    request = Request(BASE + "/predict", data=payload,
                      headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(request, timeout=10) as response:
        result = json.load(response)
    assert isinstance(result["category"], str)
    assert 0 <= result["score"] <= 1.0001
    print(subject, "->", result)
print("API smoke test passed (response format and connectivity, not classification accuracy).")
