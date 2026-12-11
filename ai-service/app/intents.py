import json
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.pipeline import Pipeline, make_pipeline


OUT_OF_SCOPE = "di_luar_konteks"
TRAINING_DATA = Path(__file__).with_name("intent_training.json")
FEATURES = {"word": (1, 2), "char_wb": (3, 5)}


def read_examples(path: Path) -> tuple[list[str], list[str]]:
    examples = json.loads(path.read_text(encoding="utf-8"))
    return (
        [question for questions in examples.values() for question in questions],
        [intent for intent, questions in examples.items() for _ in questions],
    )


def train_intent(analyzer: str = "word") -> Pipeline:
    model = make_pipeline(
        TfidfVectorizer(
            analyzer=analyzer,
            ngram_range=FEATURES[analyzer],
            strip_accents="unicode",
            sublinear_tf=True,
        ),
        LogisticRegression(C=15, class_weight="balanced", random_state=26),
    )
    return model.fit(*read_examples(TRAINING_DATA))


def classify_intent(model: Pipeline, question: str) -> str:
    scores = model.predict_proba([question])[0]
    best = scores.argmax()
    # shortcut: revisit this threshold with PIC-labeled questions before production.
    return str(model.classes_[best]) if scores[best] >= 0.36 else OUT_OF_SCOPE


if __name__ == "__main__":
    questions, expected = read_examples(TRAINING_DATA.parent.parent / "tests" / "intent_holdout.json")
    for analyzer in FEATURES:
        model = train_intent(analyzer)
        predicted = [classify_intent(model, question) for question in questions]
        print(
            f"{analyzer}: n={len(expected)} "
            f"accuracy={accuracy_score(expected, predicted):.4f} "
            f"macro_f1={f1_score(expected, predicted, average='macro'):.4f}"
        )
