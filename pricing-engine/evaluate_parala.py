import pandas as pd
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error

df=pd.read_csv("pricing-engine/data/parala_royal_delicious.csv")
df["Arrival_Date"]=pd.to_datetime(df["Arrival_Date"])
df=df.sort_values("Arrival_Date").reset_index(drop=True)
df["price"]=df["Modal_Price"]/100
df["previous_price"]=df["price"].shift(1)
df["median_previous_7"]=df["price"].shift(1).rolling(7).median()
df["days_since_previous_report"]=df["Arrival_Date"].diff().dt.days
df["target"]=df["price"]
features=[
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]

# The first seven rows have no seven-report history, so they cannot be scored.
data = df.dropna(subset=features + ["target"]).reset_index(drop=True)
example=data.loc[data["Arrival_Date"]=="2024-09-18"].iloc[0]
print("18 Sep feature check:")
print(example[["previous_price", "median_previous_7",
               "days_since_previous_report", "target"]].to_string())
# Chronological holdout: train on the earlier 80%, evaluate on the later 20%.
split = int(len(data) * 0.8)
train = data.iloc[:split]
test = data.iloc[split:]


model = CatBoostRegressor(
    loss_function="MAE",
    iterations=300,
    depth=3,
    learning_rate=0.03,
    random_seed=42,
    verbose=False,
)

model.fit(train[features], train["target"])
catboost_predictions = model.predict(test[features])
results = pd.DataFrame({
    "date": test["Arrival_Date"].dt.strftime("%Y-%m-%d"),
    "actual": test["target"],
    "previous_price_baseline": test["previous_price"],
    "previous_7_median_baseline": test["median_previous_7"],
    "catboost": catboost_predictions,
})
print("\nHoldout predictions (₹/kg):")
print(results.round(2).to_string(index=False))

print("\nMAE on the same later dates (₹/kg):")
print(f"Previous-price baseline: "
      f"{mean_absolute_error(test['target'], test['previous_price']):.2f}")
print(f"Previous-seven median:  "
      f"{mean_absolute_error(test['target'], test['median_previous_7']):.2f}")
print(f"CatBoost:               "
      f"{mean_absolute_error(test['target'], catboost_predictions):.2f}")




