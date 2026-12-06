from transformers import pipeline

# Download and load the sentiment model (only slow the first time)
ai = pipeline("sentiment-analysis",
              model="cardiffnlp/twitter-roberta-base-sentiment-latest",
              top_k=None)

def check(text):
    scores = ai([text])[0]
    best = max(scores, key=lambda s: s["score"])
    print(f"\nSentence : {text}")
    print(f"Model says: {best['label'].upper()} ({best['score']:.0%} sure)")
    for s in scores:
        print(f"   {s['label']:<9} {'#' * int(s['score'] * 30)} {s['score']:.0%}")