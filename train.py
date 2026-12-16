"""Train and evaluate a supervised fastText model on labelled ticket CSV data."""
import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path

import fasttext
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from text_utils import normalize

ROOT = Path(__file__).resolve().parent
LABEL_PREFIX = "__label__"

def read_dataset(path):
    records = {}
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not {"subject", "description", "category"}.issubset(reader.fieldnames or []):
            raise ValueError("CSV must contain subject, description, category columns.")
        for row in reader:
            text = normalize(row["subject"], row["description"])
            label = row["category"].strip().lower()
            if not text or not re.fullmatch(r"[a-z0-9_]+", label):
                raise ValueError(f"Empty text or invalid category at CSV line {reader.line_num}.")
            if text in records and records[text] != label:
                raise ValueError(f"Conflicting labels for duplicate at line {reader.line_num}.")
            records[text] = label
    rows = list(records.items())
    counts = Counter(label for _, label in rows)
    if len(counts) < 2 or min(counts.values()) < 5:
        raise ValueError("Provide at least two categories, each with five unique examples.")
    return rows, counts

def write_fasttext(rows, path):
    with path.open("w", encoding="utf-8") as file:
        for text, label in rows:
            file.write(f"{LABEL_PREFIX}{label} {text}\n")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=ROOT / "data" / "sample_tickets.csv")
    parser.add_argument("--out", type=Path, default=ROOT / "artifacts")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    rows, counts = read_dataset(args.data)
    labels = [label for _, label in rows]
    # 80% train, 20% untouched test. Fixed parameters; no test tuning.
    train, test = train_test_split(rows, test_size=0.2, random_state=42, stratify=labels)
    train_path = args.out / "train.txt"
    write_fasttext(train, train_path)
    write_fasttext(test, args.out / "test.txt")
    print(f"Unique tickets: {len(rows)} | Train: {len(train)} | Test: {len(test)}")
    print("Category counts:", dict(sorted(counts.items())))
    model = fasttext.train_supervised(
        input=str(train_path), lr=0.5, epoch=50, dim=50, wordNgrams=2,
        minCount=1, bucket=50000, loss="softmax", thread=1, verbose=0
    )
    model.save_model(str(args.out / "ticket_classifier.bin"))
    y_true = [label for _, label in test]
    y_pred = [model.predict(text, k=1)[0][0].removeprefix(LABEL_PREFIX)
              for text, _ in test]
    categories = sorted(counts)
    report = classification_report(y_true, y_pred, labels=categories,
                                   output_dict=True, zero_division=0)
    matrix = confusion_matrix(y_true, y_pred, labels=categories)
    metrics = {
        "dataset": args.data.name, "unique_tickets": len(rows),
        "training_tickets": len(train), "test_tickets": len(test),
        "accuracy": accuracy_score(y_true, y_pred),
        "macro_f1": report["macro avg"]["f1-score"],
        "categories": categories, "classification_report": report,
        "confusion_matrix": matrix.tolist(),
    }
    (args.out / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    with (args.out / "test_predictions.csv").open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["normalized_text", "true_category", "predicted_category"])
        writer.writerows((text, label, pred) for (text, label), pred in zip(test, y_pred))
    print(classification_report(y_true, y_pred, labels=categories, zero_division=0))
    print(f"Test accuracy: {metrics['accuracy']:.4f}")
    print(f"Macro F1: {metrics['macro_f1']:.4f}")
    print(f"Saved model and evaluation files to {args.out}")

if __name__ == "__main__":
    main()
