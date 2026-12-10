"""Validate a one-report price-change feature on 2024 data only."""

import pandas as pd
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error


DATA_PATH = "pricing-engine/data/shimla_royal_delicious_2022_2025.csv"
BASE_FEATURES = [
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]
CHANGE_FEATURE = "recent_price_change"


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
df["price"] = df["Modal_Price"] / 100
df["previous_price"] = df["price"].shift(1)
df["median_previous_7"] = df["price"].shift(1).rolling(7).median()
df["days_since_previous_report"] = df["Arrival_Date"].diff().dt.days
# Change from the report before last to the most recent known report.
df[CHANGE_FEATURE] = df["price"].shift(1) - df["price"].shift(2)
df["target"] = df["price"]

# Use identical rows for both models so the comparison is apples-to-apples.
data = df.dropna(subset=BASE_FEATURES + [CHANGE_FEATURE, "target"])
train = data[data["Arrival_Date"] < "2024-01-01"]
validation = data[data["Arrival_Date"].dt.year == 2024].copy()
if train.empty or validation.empty:
    raise ValueError("Expected non-empty 2022–2023 training and 2024 validation data")

def make_model():
    return CatBoostRegressor(
        loss_function="MAE",
        iterations=300,
        depth=3,
        learning_rate=0.03,
        random_seed=42,
        verbose=False,
    )


base_model = make_model()
base_model.fit(train[BASE_FEATURES], train["target"])
validation["base_catboost"] = base_model.predict(validation[BASE_FEATURES])

change_features = BASE_FEATURES + [CHANGE_FEATURE]
change_model = make_model()
change_model.fit(train[change_features], train["target"])
validation["change_catboost"] = change_model.predict(validation[change_features])

print(f"Rows: train={len(train)}, 2024 validation={len(validation)}")
print("MAE on identical 2024 validation reports (INR/kg):")
print(f"Last-price baseline:       {mean_absolute_error(validation['target'], validation['previous_price']):.2f}")
print(f"CatBoost, original inputs: {mean_absolute_error(validation['target'], validation['base_catboost']):.2f}")
print(f"CatBoost + recent change:  {mean_absolute_error(validation['target'], validation['change_catboost']):.2f}")

falling = validation[validation["target"] < validation["previous_price"]]
print(f"\nFalling-price validation reports: {len(falling)}")
if not falling.empty:
    print(f"Last-price MAE:            {mean_absolute_error(falling['target'], falling['previous_price']):.2f}")
    print(f"Original CatBoost MAE:     {mean_absolute_error(falling['target'], falling['base_catboost']):.2f}")
    print(f"With-change CatBoost MAE:  {mean_absolute_error(falling['target'], falling['change_catboost']):.2f}")
