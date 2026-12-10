"""Clean-history backtest; unresolved scale outliers are removed before lags."""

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
    "Min_Price",
    "Modal_Price",
    "Max_Price",
]
SUSPECT_PRICE_LIMIT = 500_000  # raw INR/quintal; all three fields exceeded this in flagged rows


parts = []
for year in (2022, 2023, 2025):
    source = ds.dataset(DATA_DIR / f"mandi_daily_{year}.parquet", format="parquet")
    parts.append(source.to_table(columns=COLUMNS, filter=FILTER).to_pandas())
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

price_columns = ["Min_Price", "Modal_Price", "Max_Price"]
suspect_mask = df[price_columns].ge(SUSPECT_PRICE_LIMIT).any(axis=1)
suspect_records = df.loc[suspect_mask, COLUMNS].copy()
suspect_records["review_status"] = (
    "unresolved: source correction not verified; excluded before feature construction"
)
suspect_path = DATA_DIR / "sirmore_kasmir_shimla_ii_flagged_suspect_records.csv"
suspect_records.to_csv(suspect_path, index=False)

# No replacement values are imputed. Remove unresolved reports before computing
# any lag, rolling statistic, elapsed-time feature, or forecast baseline.
clean = df.loc[~suspect_mask].copy().sort_values("Arrival_Date").reset_index(drop=True)
clean["price"] = clean["Modal_Price"] / 100
clean["previous_price"] = clean["price"].shift(1)
clean["median_previous_7"] = clean["price"].shift(1).rolling(7).median()
clean["days_since_previous_report"] = clean["Arrival_Date"].diff().dt.days
clean["target"] = clean["price"]

features = [
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]
data = clean.dropna(subset=features + ["target"]).copy()
train = data[data["Arrival_Date"] < "2025-01-01"]
test = data[data["Arrival_Date"].dt.year == 2025].copy()
if train.empty or test.empty:
    raise ValueError(f"Expected non-empty train/test sets, got {len(train)}/{len(test)}")
if test["Arrival_Date"].isin(suspect_records["Arrival_Date"]).any():
    raise ValueError("A suspect record remains in the holdout history")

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

out = test[["Arrival_Date", "target", "previous_price", "median_previous_7", "days_since_previous_report", "catboost"]].copy()
out = out.rename(columns={
    "Arrival_Date": "date",
    "target": "actual_inr_per_kg",
    "previous_price": "last_price_baseline_inr_per_kg",
    "median_previous_7": "median_previous_7_inr_per_kg",
    "catboost": "catboost_inr_per_kg",
})
out_path = DATA_DIR / "sirmore_kasmir_shimla_ii_large_2025_cleaned_backtest.csv"
out.to_csv(out_path, index=False)

print("Series: Sirmore / Paonta Sahib / Apple / Kasmir/Shimla - II / Large")
print(f"Unresolved suspect rows flagged and excluded before features: {len(suspect_records)}")
if not suspect_records.empty:
    print(suspect_records[["Arrival_Date", "Min_Price", "Modal_Price", "Max_Price"]].to_string(index=False))
print("\nClean reports by year:")
print(clean.groupby(clean["Arrival_Date"].dt.year)["Arrival_Date"].nunique().to_string())
print(f"\nRows: train={len(train)}, 2025 holdout={len(test)}")
print(f"Training dates: {train['Arrival_Date'].min().date()} to {train['Arrival_Date'].max().date()}")
print(f"Holdout dates: {test['Arrival_Date'].min().date()} to {test['Arrival_Date'].max().date()}")
print("\nMAE on identical cleaned-history 2025 reports (INR/kg):")
print(f"Last-price baseline: {mean_absolute_error(test['target'], test['previous_price']):.2f}")
print(f"Seven-report median: {mean_absolute_error(test['target'], test['median_previous_7']):.2f}")
print(f"CatBoost:            {mean_absolute_error(test['target'], test['catboost']):.2f}")

falling = test[test["target"] < test["previous_price"]]
print(f"\nFalling-price reports: {len(falling)}")
if not falling.empty:
    print(f"Last-price MAE on falling reports: {mean_absolute_error(falling['target'], falling['previous_price']):.2f}")
    print(f"CatBoost MAE on falling reports:    {mean_absolute_error(falling['target'], falling['catboost']):.2f}")
    print(f"CatBoost overpredicted on {int((falling['catboost'] > falling['target']).sum())}/{len(falling)} falling reports")
print(f"\nFlagged records: {suspect_path}")
print(f"Per-date predictions: {out_path}")
