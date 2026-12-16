"""Train the CatBoost quantile models used by the live pricing service."""

import json

import pandas as pd
from catboost import CatBoostRegressor
from data_loader import BASE_DIR, load_price_history


MODEL_DIR = BASE_DIR / "catboost_models"
SERIES_KEYS = ["District", "Market", "Variety", "Grade"]
CATEGORICAL_FEATURES = ["District", "Market", "Variety", "Grade"]
FEATURES = CATEGORICAL_FEATURES + [
    "month",
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]


def load_training_rows():
    df = load_price_history()
    df["target"] = df["price"]
    df = df.dropna(subset=FEATURES + ["target"]).copy()
    if df.empty:
        raise ValueError("No training rows have the seven-report history the model requires")

    for column in CATEGORICAL_FEATURES:
        df[column] = df[column].astype(str)
    return df


def main():
    df = load_training_rows()
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    quantiles = {
        "q10": "Quantile:alpha=0.1",
        "q50": "MAE",
        "q90": "Quantile:alpha=0.9",
    }
    for name, loss in quantiles.items():
        model = CatBoostRegressor(
            loss_function=loss,
            iterations=300,
            depth=3,
            learning_rate=0.03,
            random_seed=42,
            verbose=False,
            allow_writing_files=False,
        )
        model.fit(df[FEATURES], df["target"], cat_features=CATEGORICAL_FEATURES)
        model.save_model(str(MODEL_DIR / f"model_{name}.cbm"))
        print(f"Saved {name}: {MODEL_DIR / f'model_{name}.cbm'}")

    metadata = {
        "dataset": "data/mandi_daily_*.parquet + data/himachal_model_schema_prices_2022_2025.csv",
        "training_rows": int(len(df)),
        "training_period": [
            str(df["Arrival_Date"].min().date()),
            str(df["Arrival_Date"].max().date()),
        ],
        "features": FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "target": "Modal_Price / 100 (INR/kg)",
        "features_from_history": [
            "previous_price",
            "median_previous_7",
            "days_since_previous_report",
        ],
        "model": "CatBoostRegressor",
        "settings": {
            "iterations": 300,
            "depth": 3,
            "learning_rate": 0.03,
            "random_seed": 42,
            "losses": quantiles,
        },
    }
    (MODEL_DIR / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Trained on {len(df)} rows; last source report: {df['Arrival_Date'].max().date()}")


if __name__ == "__main__":
    main()
