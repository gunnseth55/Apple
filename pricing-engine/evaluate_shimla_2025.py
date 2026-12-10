"""Walk-forward backtest for Royal Delicious at Shimla market, 2025 holdout."""

import pandas as pd
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error


DATA_PATH = "pricing-engine/data/shimla_royal_delicious_2022_2025.csv"
FEATURES = [
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]


df = pd.read_csv(DATA_PATH)
df = df[
    (df["State"] == "Himachal Pradesh")
    & (df["District"] == "Shimla")
    & (df["Market"] == "Shimla")
    & (df["Commodity"] == "Apple")
    & (df["Variety"] == "Royal Delicious")
    & (df["Grade"] == "Medium")
].copy()
df["Arrival_Date"] = pd.to_datetime(df["Arrival_Date"])
df = df.sort_values("Arrival_Date").reset_index(drop=True)

# Source modal price is ₹/quintal; model target and features are ₹/kg.
df["price"] = df["Modal_Price"] / 100
df["previous_price"] = df["price"].shift(1)
df["median_previous_7"] = df["price"].shift(1).rolling(7).median()
df["days_since_previous_report"] = df["Arrival_Date"].diff().dt.days
df["target"] = df["price"]
data = df.dropna(subset=FEATURES + ["target"]).copy()

train = data[data["Arrival_Date"] < "2025-01-01"]
test = data[data["Arrival_Date"].dt.year == 2025]
if train.empty or test.empty:
    raise ValueError(f"Expected non-empty train/test sets, got {len(train)}/{len(test)}")

model = CatBoostRegressor(
    loss_function="MAE",
    iterations=300,
    depth=3,
    learning_rate=0.03,
    random_seed=42,
    verbose=False,
)
model.fit(train[FEATURES], train["target"])
test = test.copy()
test["catboost"] = model.predict(test[FEATURES])
test["last_price_error"] = (test["previous_price"] - test["target"]).abs()
test["catboost_error"] = (test["catboost"] - test["target"]).abs()

print(f"Rows: train={len(train)}, 2025 holdout={len(test)}")
print(f"Training dates: {train['Arrival_Date'].min().date()} to {train['Arrival_Date'].max().date()}")
print(f"Holdout dates: {test['Arrival_Date'].min().date()} to {test['Arrival_Date'].max().date()}")
print("\n2025 results (INR/kg):")
print(
    test[["Arrival_Date", "target", "previous_price", "catboost"]]
    .rename(columns={
        "Arrival_Date": "date",
        "target": "actual",
        "previous_price": "last_price_baseline",
    })
    .round(2)
    .to_string(index=False)
)
print("\nMAE on the same 2025 dates (INR/kg):")
print(f"Last-price baseline: {mean_absolute_error(test['target'], test['previous_price']):.2f}")
print(f"CatBoost:            {mean_absolute_error(test['target'], test['catboost']):.2f}")

falling = test[test["target"] < test["previous_price"]]
print(f"\nFalling-price reports: {len(falling)}")
if not falling.empty:
    print(f"Last-price MAE on falling reports: {mean_absolute_error(falling['target'], falling['previous_price']):.2f}")
    print(f"CatBoost MAE on falling reports:    {mean_absolute_error(falling['target'], falling['catboost']):.2f}")
    print(f"CatBoost overpredicted on {int((falling['catboost'] > falling['target']).sum())}/{len(falling)} falling reports")
