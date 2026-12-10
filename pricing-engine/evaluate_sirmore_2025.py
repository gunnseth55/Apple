"""Walk-forward backtest for Sirmore / Paonta Sahib / Kasmir-Shimla II / Large."""

from pathlib import Path

import pandas as pd
import pyarrow.dataset as ds
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error


DATA_DIR = Path("pricing-engine/data")
FILTER = (
    (ds.field("District") == "Sirmore")
    & (ds.field("Commodity") == "Apple")
    & (ds.field("Variety") == "Kasmir/Shimla - II")
)
COLUMNS = [
    "State",
    "District",
    "Market",
    "Commodity",
    "Variety",
    "Grade",
    "Arrival_Date",
    "Modal_Price",
]


parts = []
for year in (2022, 2023, 2025):
    source = ds.dataset(DATA_DIR / f"mandi_daily_{year}.parquet", format="parquet")
    parts.append(source.to_table(columns=COLUMNS, filter=FILTER).to_pandas())

# The 2024 rows were filtered from the same archive because the full 2024 file
# was unusually slow to download.
parts.append(pd.read_csv(DATA_DIR / "sirmore_kasmir_shimla_ii_2024.csv"))
df = pd.concat(parts, ignore_index=True)
df = df[
    (df["State"] == "Himachal Pradesh")
    & (df["District"] == "Sirmore")
    & (df["Market"] == "Paonta Sahib")
    & (df["Commodity"] == "Apple")
    & (df["Variety"] == "Kasmir/Shimla - II")
    & (df["Grade"] == "Large")
].copy()
df["Arrival_Date"] = pd.to_datetime(df["Arrival_Date"])
df = df.sort_values("Arrival_Date").reset_index(drop=True)

duplicates = df.duplicated(subset=["Arrival_Date"]).sum()
if duplicates:
    raise ValueError(f"Found {duplicates} duplicate dates for the selected market/grade series")

# Source modal price is INR/quintal; convert to INR/kg.
df["price"] = df["Modal_Price"] / 100
df["previous_price"] = df["price"].shift(1)
df["median_previous_7"] = df["price"].shift(1).rolling(7).median()
df["days_since_previous_report"] = df["Arrival_Date"].diff().dt.days
df["target"] = df["price"]

features = [
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]
data = df.dropna(subset=features + ["target"]).copy()
train = data[data["Arrival_Date"] < "2025-01-01"]
test = data[data["Arrival_Date"].dt.year == 2025].copy()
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
model.fit(train[features], train["target"])
test["catboost"] = model.predict(test[features])

out = test[["Arrival_Date", "target", "previous_price", "median_previous_7", "catboost"]].copy()
out = out.rename(columns={
    "Arrival_Date": "date",
    "target": "actual_inr_per_kg",
    "previous_price": "last_price_baseline_inr_per_kg",
    "median_previous_7": "median_previous_7_inr_per_kg",
    "catboost": "catboost_inr_per_kg",
})
out_path = DATA_DIR / "sirmore_kasmir_shimla_ii_large_2025_backtest.csv"
out.to_csv(out_path, index=False)

print("Series: Sirmore / Paonta Sahib / Apple / Kasmir/Shimla - II / Large")
print("Reports by year:")
print(df.groupby(df["Arrival_Date"].dt.year)["Arrival_Date"].nunique().to_string())
print(f"\nRows: train={len(train)}, 2025 holdout={len(test)}")
print(f"Training dates: {train['Arrival_Date'].min().date()} to {train['Arrival_Date'].max().date()}")
print(f"Holdout dates: {test['Arrival_Date'].min().date()} to {test['Arrival_Date'].max().date()}")
print("\nMAE on identical 2025 reports (INR/kg):")
print(f"Last-price baseline: {mean_absolute_error(test['target'], test['previous_price']):.2f}")
print(f"Seven-report median: {mean_absolute_error(test['target'], test['median_previous_7']):.2f}")
print(f"CatBoost:            {mean_absolute_error(test['target'], test['catboost']):.2f}")

falling = test[test["target"] < test["previous_price"]]
print(f"\nFalling-price reports: {len(falling)}")
if not falling.empty:
    print(f"Last-price MAE on falling reports: {mean_absolute_error(falling['target'], falling['previous_price']):.2f}")
    print(f"CatBoost MAE on falling reports:    {mean_absolute_error(falling['target'], falling['catboost']):.2f}")
    print(f"CatBoost overpredicted on {int((falling['catboost'] > falling['target']).sum())}/{len(falling)} falling reports")
print(f"\nPer-date predictions saved to {out_path}")
