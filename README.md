# Ticket Classification Middleware — fastText only

This is a standalone CPU-based text classification service based on the fastText
method in *Bag of Tricks for Efficient Text Classification* (Joulin et al.).
It does not implement routing, frontend, database, priority rules, or any
transformer/LLM enhancement.

## Input and output

Input to the API is a ticket subject and description. Output is the predicted
category and the raw fastText prediction score (not calibrated confidence).

The supplied CSV contains 160 manually authored synthetic demonstration tickets
(20 per category). It is for verifying the pipeline, not real-world accuracy.

## 1. Extract the ZIP

Open the extracted `ticket_middleware` folder in VS Code, then open Terminal >
New Terminal. All subsequent commands run inside that folder.

## 2. Create an isolated environment

Recommended: 64-bit Python 3.11 and Anaconda/Miniconda.

```sh
conda create -n ticket_ml python=3.11 -y
conda activate ticket_ml
python --version
python -m pip install -r requirements.txt
```

If using standard Python without conda instead, create a virtual environment:

```sh
python -m venv .venv
```

Windows PowerShell: `.\.venv\Scripts\Activate.ps1` (Windows Command Prompt:
`.venv\Scripts\activate.bat`). Mac/Linux: `source .venv/bin/activate`.
Then run `python -m pip install -r requirements.txt`.
Use Python 3.11 for the venv; don't use a newer default Python without checking
wheel compatibility. The pinned NumPy 1.x avoids a known incompatibility in
fastText's older prediction wrapper with NumPy 2.x.

Verify imports:

```sh
python -c "import fasttext, fastapi, sklearn; print('Dependencies OK')"
```

## 3. Train and evaluate the model

```sh
python train.py
```

The script reads data/sample_tickets.csv, normalizes text, removes exact
duplicate texts, rejects inconsistent duplicates, makes a seeded stratified 80/20
split, trains a supervised fastText classifier with word bigrams and softmax,
and evaluates the model on the held-out test set. It prints a classification
report, accuracy and macro F1. No test-set tuning is performed.

Files created in artifacts/:

- ticket_classifier.bin — the saved trained model
- train.txt and test.txt — fastText training/test format
- metrics.json — accuracy, macro F1, class-wise report and confusion matrix
- test_predictions.csv — true and predicted labels for each held-out example

To use your own labelled data:
```sh
python train.py --data data/your_tickets.csv
```

Keep the CSV header: subject,description,category. Use lowercase category
identifiers with underscores rather than spaces. Remove sensitive information
and near-duplicates before training. Ensure enough representative examples per
category. Use independent real tickets for a meaningful evaluation.

## 4. Start the API server

```sh
python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Keep this terminal open. The API loads the model once at startup.
If the model is missing, run the training command first. If port 8000 is busy,
stop the other server; the sample API test expects port 8000.

## 5. Generate a live prediction

Open http://127.0.0.1:8000/docs in a browser. Expand POST /predict,
click Try it out, and enter:

```json
{
  "subject": "VPN problem",
  "description": "Unable to connect to the company VPN."
}
```

Click Execute. HTTP 200 means success. Example response from the included model (a retrained model may differ):
```json
{
  "category": "network",
  "score": 0.418614
}
```

GET /health returns {"status":"ok","model":"fastText"} when the server is ready.

In a second terminal in the same directory, activate ticket_ml and run:
```sh
python test_api.py
```

This checks connectivity, output fields and numeric range. It is a smoke test,
not a measure of predictive performance. Stop server with Ctrl+C.

## 6. Files and responsibilities

- text_utils.py: identical normalization at training and inference.
- train.py: training, test split, metrics and binary model creation.
- app.py: FastAPI model serving (no business logic).
- test_api.py: example client for four live requests.
- data/sample_tickets.csv: synthetic input dataset.
- requirements.txt: pinned dependencies.

Future integration: call POST /predict from the application backend. This API
does not assign departments or agents, make decisions about priority, or store
tickets. Do not expose the local demonstration server publicly without
authentication, privacy controls, and deployment hardening.

## Verified example run

The included saved model was trained in an isolated Python 3.12 environment
using requirements.txt. Python 3.11 is recommended for students; the package
has not been separately tested on Windows or macOS here.

The run produced 128 training and 32 test tickets, 84.38% test accuracy and
0.8383 macro F1. The tiny synthetic test set does not establish real-world
performance. All four example requests returned HTTP 200 and the expected
category; a punctuation-only ticket returned HTTP 422.

See training_output.txt, api_test_output.txt and artifacts/metrics.json.
The model directory is included so you can run inference immediately after
dependency installation, or reproduce the training first.

## React frontend

See FRONTEND_INTEGRATION.md for the React components and local API integration instructions.
