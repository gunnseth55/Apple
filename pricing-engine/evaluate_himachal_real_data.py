"""Evaluate real Himachal Pradesh apple reports against a 2025 holdout."""

from pathlib import Path

import numpy as np
import pandas as pd
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


DATA_PATH = Path("pricing-engine/data/himachal_model_schema_prices_2022_2025.csv")
OUTPUT_PATH = Path("pricing-engine/data/himachal_royal_delicious_2025_backtest.csv")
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
SERIES_KEYS = ["District", "Market", "Variety", "Grade"]
CATEGORICAL_FEATURES = ["District", "Market", "Variety", "Grade"]
FEATURES = CATEGORICAL_FEATURES + [
    "month",
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]


df = pd.read_csv(DATA_PATH)
df["Arrival_Date"] = pd.to_datetime(df["Arrival_Date"])
df = df[
    df["District"].isin(MODEL_DISTRICTS)
    & df["Variety"].isin(MODEL_VARIETIES)
    & (df["Commodity"] == "Apple")
].copy()
df = df.sort_values(SERIES_KEYS + ["Arrival_Date"]).reset_index(drop=True)

# Keep the observed report as the target. Do not invent the missing arrivals field.
price_columns = ["Min_Price", "Modal_Price", "Max_Price"]
invalid_order = (df["Min_Price"] > df["Modal_Price"]) | (df["Modal_Price"] > df["Max_Price"])
nonpositive = (df[price_columns] <= 0).any(axis=1)
if invalid_order.any() or nonpositive.any():
    raise ValueError(
        f"Review data quality before fitting: invalid_price_order={invalid_order.sum()}, "
        f"nonpositive_price_rows={nonpositive.sum()}"
    )

duplicates = df.duplicated(SERIES_KEYS + ["Arrival_Date"]).sum()
if duplicates:
    raise ValueError(f"Found {duplicates} duplicate reports for a market/grade/date series")

# Sort within each market-variety-grade series, then use only earlier reports.
grouped_price = df.groupby(SERIES_KEYS, sort=False)["Modal_Price"]
grouped_dates = df.groupby(SERIES_KEYS, sort=False)["Arrival_Date"]
df["price"] = df["Modal_Price"] / 100  # INR/quintal to INR/kg
df["month"] = df["Arrival_Date"].dt.month
df["previous_price"] = df.groupby(SERIES_KEYS, sort=False)["price"].shift(1)
df["median_previous_7"] = df.groupby(SERIES_KEYS, sort=False)["price"].transform(
    lambda values: values.shift(1).rolling(7).median()
)
df["days_since_previous_report"] = grouped_dates.diff().dt.days
df["target"] = df["price"]
data = df.dropna(subset=FEATURES + ["target"]).copy()

train = data[data["Arrival_Date"] < "2025-01-01"].copy()
test = data[data["Arrival_Date"].dt.year == 2025].copy()
if train.empty or test.empty:
    raise ValueError(f"Expected non-empty train/test sets, got {len(train)}/{len(test)}")

for column in CATEGORICAL_FEATURES:
    train[column] = train[column].astype(str)
    test[column] = test[column].astype(str)

model = CatBoostRegressor(
    loss_function="MAE",
    iterations=300,
    depth=3,
    learning_rate=0.03,
    random_seed=42,
    verbose=False,
)
model.fit(train[FEATURES], train["target"], cat_features=CATEGORICAL_FEATURES)
test["catboost"] = model.predict(test[FEATURES])

test["last_price_baseline"] = test["previous_price"]
test["seven_report_median_baseline"] = test["median_previous_7"]
out_columns = [
    "Arrival_Date",
    "District",
    "Market",
    "Variety",
    "Grade",
    "target",
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
    "last_price_baseline",
    "seven_report_median_baseline",
    "catboost",
]
out = test[out_columns].rename(
    columns={
        "Arrival_Date": "report_date",
        "target": "actual_inr_per_kg",
        "previous_price": "last_reported_price_inr_per_kg",
        "median_previous_7": "previous_7_report_median_inr_per_kg",
        "days_since_previous_report": "days_since_previous_report",
        "last_price_baseline": "last_price_baseline_inr_per_kg",
        "seven_report_median_baseline": "seven_report_median_baseline_inr_per_kg",
        "catboost": "catboost_prediction_inr_per_kg",
    }
)
out.to_csv(OUTPUT_PATH, index=False)


def metrics(actual, predicted):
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


print(f"Source rows: {len(df)}")
print(f"Districts observed: {', '.join(sorted(df['District'].unique()))}")
print(f"Varieties observed: {', '.join(sorted(df['Variety'].unique()))}")
print(f"Training rows: {len(train)} ({train['Arrival_Date'].min().date()} to {train['Arrival_Date'].max().date()})")
print(f"2025 test rows: {len(test)} ({test['Arrival_Date'].min().date()} to {test['Arrival_Date'].max().date()})")
print("\nTest metrics (same 2025 rows; prices INR/kg):")
for name, prediction in [
    ("Last-price baseline", test["last_price_baseline"]),
    ("Seven-report median", test["seven_report_median_baseline"]),
    ("CatBoost", test["catboost"]),
]:
    values = metrics(test["target"], prediction)
    print(
        f"{name}: MAE={values['MAE INR/kg']:.2f}, "
        f"RMSE={values['RMSE INR/kg']:.2f}, MAPE={values['MAPE %']:.1f}%, "
        f"R2={values['R2']:.3f}, within 10%={values['within 10% %']:.1f}%"
    )

print(f"\nPredictions saved to {OUTPUT_PATH}")
