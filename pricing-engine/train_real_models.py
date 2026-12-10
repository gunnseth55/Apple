"""Train the app's three quantile .joblib models on observed market prices.

By default, artifacts go to pricing-engine/real_model_artifacts so the current
synthetic models remain untouched. The real source has no arrival quantity,
so arrivals_quintal is not a training feature.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
import joblib


DATA_PATH = Path("pricing-engine/data/himachal_model_schema_prices_2022_2025.csv")
MODEL_DISTRICTS = ["Shimla", "Kinnaur", "Kullu", "Mandi", "Chamba"]
MODEL_VARIETIES = [
    "Royal Delicious",
    "Golden Delicious",
    "Red Delicious",
    "Gala",
    "Kinnaur Red",
    "Granny Smith",
    "Red Love",
]
CATEGORICAL = ["district", "variety"]
NUMERIC = ["month"]
FEATURES = CATEGORICAL + NUMERIC
QUANTILES = {"q10": 0.10, "q50": 0.50, "q90": 0.90}


def make_model(alpha: float) -> Pipeline:
    # Explicitly list numeric inputs and drop other columns. This lets the
    # current API's arrivals_quintal field be ignored instead of passed through.
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
            ("num", "passthrough", NUMERIC),
        ],
        remainder="drop",
    )
    return Pipeline(
        steps=[
            ("prep", preprocessor),
            (
                "reg",
                GradientBoostingRegressor(
                    loss="quantile",
                    alpha=alpha,
                    n_estimators=100,
                    random_state=42,
                ),
            ),
        ]
    )


def build_rows() -> pd.DataFrame:
    df = pd.read_csv(DATA_PATH)
    df["Arrival_Date"] = pd.to_datetime(df["Arrival_Date"])
    df = df[
        df["District"].isin(MODEL_DISTRICTS)
        & df["Variety"].isin(MODEL_VARIETIES)
        & (df["Commodity"] == "Apple")
    ].copy()
    if df.empty:
        raise ValueError(f"No matching records in {DATA_PATH}")

    if ((df["Min_Price"] > df["Modal_Price"]) | (df["Modal_Price"] > df["Max_Price"])).any():
        raise ValueError("Found rows where min ≤ modal ≤ max does not hold")
    if (df[["Min_Price", "Modal_Price", "Max_Price"]] <= 0).any(axis=None):
        raise ValueError("Found nonpositive reported prices")

    df["district"] = df["District"]
    df["variety"] = df["Variety"]
    df["month"] = df["Arrival_Date"].dt.month
    df["target"] = df["Modal_Price"] / 100  # INR/quintal to INR/kg
    return df.sort_values("Arrival_Date").reset_index(drop=True)


def calculate_metrics(actual, predicted):
    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)
    errors = predicted - actual
    return {
        "MAE INR/kg": mean_absolute_error(actual, predicted),
        "RMSE INR/kg": np.sqrt(mean_squared_error(actual, predicted)),
        "MAPE %": np.mean(np.abs(errors) / np.abs(actual)) * 100,
        "R2": r2_score(actual, predicted),
        "within 10% %": np.mean(np.abs(errors) / np.abs(actual) <= 0.10) * 100,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output-dir",
        default="pricing-engine/real_model_artifacts",
        help="Where to write model_q10.joblib, model_q50.joblib, and model_q90.joblib",
    )
    args = parser.parse_args()
    output_dir = Path(args.output_dir)

    df = build_rows()
    train = df[df["Arrival_Date"] < "2025-01-01"].copy()
    test = df[df["Arrival_Date"].dt.year == 2025].copy()
    if train.empty or test.empty:
        raise ValueError(f"Expected non-empty 2022–2024 train and 2025 test sets: {len(train)}/{len(test)}")

    X_train = train[FEATURES]
    y_train = train["target"]
    X_test = test[FEATURES]
    y_test = test["target"]

    # Baselines use prior reports from the same district/market/variety/grade
    # series. Build them across the sorted timeline without using current prices.
    series = ["District", "Market", "Variety", "Grade"]
    by_series_price = df.groupby(series, sort=False)["target"]
    by_series_date = df.groupby(series, sort=False)["Arrival_Date"]
    df["last_price_baseline"] = by_series_price.shift(1)
    df["seven_report_median_baseline"] = by_series_price.transform(
        lambda values: values.shift(1).rolling(7).median()
    )
    df["days_since_previous_report"] = by_series_date.diff().dt.days
    eval_rows = df[df["Arrival_Date"].dt.year == 2025].dropna(
        subset=["last_price_baseline", "seven_report_median_baseline"]
    )
    if eval_rows.empty:
        raise ValueError("No 2025 rows have the seven-report baseline history")

    holdout_models = {}
    for name, alpha in QUANTILES.items():
        holdout_models[name] = make_model(alpha)
        holdout_models[name].fit(X_train, y_train)

    eval_X = eval_rows[FEATURES]
    eval_y = eval_rows["target"]
    q10 = holdout_models["q10"].predict(eval_X)
    q50 = holdout_models["q50"].predict(eval_X)
    q90 = holdout_models["q90"].predict(eval_X)

    print(f"Matched reports: {len(df)}")
    print(f"Observed districts: {', '.join(sorted(df['district'].unique()))}")
    print(f"Observed varieties: {', '.join(sorted(df['variety'].unique()))}")
    print(f"Training reports: {len(train)} ({train['Arrival_Date'].min().date()} to {train['Arrival_Date'].max().date()})")
    print(f"2025 reports with both baseline histories: {len(eval_rows)}")
    print("\n2025 holdout metrics on identical rows (INR/kg):")
    for name, predictions in [
        ("Last-price baseline", eval_rows["last_price_baseline"]),
        ("Seven-report median", eval_rows["seven_report_median_baseline"]),
        ("q50 model", q50),
    ]:
        m = calculate_metrics(eval_y, predictions)
        print(
            f"{name}: MAE={m['MAE INR/kg']:.2f}, RMSE={m['RMSE INR/kg']:.2f}, "
            f"MAPE={m['MAPE %']:.1f}%, R2={m['R2']:.3f}, "
            f"within 10%={m['within 10% %']:.1f}%"
        )
    interval_coverage = np.mean((eval_y >= q10) & (eval_y <= q90)) * 100
    mean_interval_width = np.mean(q90 - q10)
    print(f"q10–q90 interval coverage: {interval_coverage:.1f}% (nominal 80%)")
    print(f"Mean q10–q90 interval width: {mean_interval_width:.2f} INR/kg")

    # After reporting the untouched 2025 holdout evaluation, refit final
    # artifacts on all available real reports for future predictions.
    output_dir.mkdir(parents=True, exist_ok=True)
    final_models = {}
    for name, alpha in QUANTILES.items():
        model = make_model(alpha)
        model.fit(df[FEATURES], df["target"])
        final_models[name] = model
        joblib.dump(model, output_dir / f"model_{name}.joblib")

    metadata = {
        "dataset": str(DATA_PATH),
        "training_period": [str(df["Arrival_Date"].min().date()), str(df["Arrival_Date"].max().date())],
        "features": FEATURES,
        "target": "Modal_Price / 100 (INR/kg)",
        "arrival_quantity_used": False,
        "model_settings": {"n_estimators": 100, "random_state": 42, "loss": "quantile"},
        "coverage_warning": "Exact data contains Royal Delicious only in Chamba, Mandi, and Shimla.",
    }
    (output_dir / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"\nFinal q10/q50/q90 .joblib models and metadata saved to {output_dir}")


if __name__ == "__main__":
    main()
