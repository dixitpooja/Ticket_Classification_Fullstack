# Ticket classification — React + FastAPI

The React frontend uses the original Python/fastText middleware. No model,
dataset, training code, database, ticket-routing logic or Node/Express backend
has been added or changed. The pre-trained model is included.

## 1. Folder structure

```text
ticket_middleware/
├── app.py                         # FastAPI endpoints
├── train.py                       # Original model training
├── text_utils.py                  # Original text normalization
├── test_api.py                    # Original API smoke test
├── requirements.txt
├── artifacts/ticket_classifier.bin
├── data/sample_tickets.csv
├── README.md                      # Original middleware documentation
├── FRONTEND_INTEGRATION.md
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js             # Local frontend/API connection
    ├── index.html
    ├── src/
    │   ├── main.jsx               # React entry
    │   ├── App.jsx                # Application state & component coordination
    │   ├── styles.css
    │   ├── components/
    │   │   ├── Header.jsx          # Health indicator
    │   │   ├── TicketForm.jsx      # Subject and description
    │   │   └── PredictionResult.jsx # Result, loading and error display
    │   └── services/
    │       └── ticketApi.js       # fetch() calls to FastAPI through the proxy
    └── tests/
        └── browser-smoke.cjs      # Optional live integration test
```

## 2. Prerequisites (Mac using Homebrew, without Conda)

Extract the ZIP, then open the extracted ticket_middleware folder in VS Code.
Use Terminal > New Terminal. Verify that app.py is in your current folder with
`pwd` and `ls`. If you are in Downloads instead, for example:

```sh
cd ~/Downloads/ticket_middleware
```

If Python 3.11 or Node.js are not installed:

```sh
brew install python@3.11 node
python3.11 --version
node --version
npm --version
```

Python 3.11 is the recommended version for the original pinned dependencies.
Use Node.js 22 LTS or newer. If the backend is already installed and working,
reuse that backend environment; do not reinstall unnecessarily.

## 3. Terminal 1 — run the backend

From the ticket_middleware folder:

```sh
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

If you already have .venv, just activate it. If you have an existing, trained
model for this project, you may replace the included model with your own
compatible artifact. Training is optional; the supplied model is already saved.

```sh
# Optional: reproduce training on the supplied synthetic dataset.
python train.py

# Required: start the API.
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Keep Terminal 1 running. Open http://127.0.0.1:8000/health in a browser.
Expected JSON: {"status":"ok","model":"fastText"}.
The interactive API documentation is at http://127.0.0.1:8000/docs.

If fasttext-wheel cannot install on your Mac/Python combination, try the
environment that was previously used successfully for this middleware.
Do not silently upgrade NumPy to version 2 or change the training code.

## 4. Terminal 2 — run React

Open a *new* terminal. From ticket_middleware:

```sh
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173 in your browser. Keep both terminals running.
The frontend header should show "API connected".

## 5. How the connection works

```text
TicketForm.jsx
    -> App.jsx calls classifyTicket(subject, description)
    -> services/ticketApi.js sends POST /api/predict
    -> Vite proxy rewrites /api/predict to /predict
    -> FastAPI app.py on 127.0.0.1:8000
    -> text_utils.normalize()
    -> trained fastText model
    <- JSON {category, score}
    <- React updates state
    -> PredictionResult.jsx displays category and score
```

The browser requests the React application's own origin, so no CORS middleware
is needed for this local Vite setup. Vite forwards the request to the Python API.
The header uses the same proxy for GET /api/health.

Relevant frontend service:
```js
fetch('/api/predict', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ subject, description }),
})
```

Actual backend route: POST http://127.0.0.1:8000/predict.
If the FastAPI port changes, update the target in frontend/vite.config.js
and restart Vite. If port 5173 is occupied, stop the other application; Vite
uses strictPort so the URL does not silently change.

## 6. Test the complete connection

1. On the frontend, click Use example.
2. Confirm the subject is VPN problem and the description is
   Unable to connect to the company VPN.
3. Click Classify ticket.
4. Expected output with the supplied model:
   - Category: Network
   - API label: network
   - Raw model score: 41.86%

Actual API response:
```json
{"category":"network","score":0.418614}
```

Additional examples (original included model):
| Subject | Description | Expected category |
| --- | --- | --- |
| Battery issue | My laptop battery is not charging. | hardware |
| Password reset | I forgot my password and cannot sign in. | access_management |
| Suspicious email | I received a phishing email with a suspicious attachment. | cybersecurity |

Open Developer Tools > Network and select the predict request to inspect its
JSON request, response and HTTP status. A successful prediction returns 200.

For API-only verification, open another terminal in ticket_middleware,
activate the same environment and execute `python test_api.py`.

For a frontend build check, run `npm run build` from frontend.
The output is generated in dist/. To test that build locally, stop the dev
server and run `npm run preview` with the backend still running.
A production static host would require its own /api reverse proxy or a
different explicitly configured deployment connection.

## 7. Troubleshooting

| Symptom | Action |
| --- | --- |
| API offline | Start the Python backend, then click Check again. |
| Error loading model | Confirm artifacts/ticket_classifier.bin exists, or train.py generates it. |
| npm: command not found | Install Node via Homebrew and reopen the terminal. |
| Blank description | Enter the required description; submit is disabled for a blank description. |
| HTTP 422 | Enter meaningful text instead of punctuation alone; respect input limits. |
| Port already in use | Stop existing server with Ctrl+C or update the configured ports together. |
| Modified files not reflected | Make sure you opened the newly extracted frontend and restarted Vite if config changed. |

## Scope and limitations

The interface is intentionally local, with no ticket routing, database, login,
or agent assignment. The sample model was trained on a tiny synthetic dataset;
its raw fastText score is not a calibrated probability of correctness. Real
deployment requires representative data, evaluation, authentication, privacy
and secure deployment configuration.
