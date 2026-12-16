from datetime import date
from pathlib import Path
from typing import Optional

from catboost import CatBoostRegressor
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import pandas as pd


BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "himachal_model_schema_prices_2022_2025.csv"
MODEL_DIR = BASE_DIR / "catboost_models"
SERIES_KEYS = ["District", "Market", "Variety", "Grade"]
CATEGORICAL_FEATURES = ["District", "Market", "Variety", "Grade"]
FEATURES = CATEGORICAL_FEATURES + [
    "month",
    "previous_price",
    "median_previous_7",
    "days_since_previous_report",
]

app = FastAPI(title="Mandi Price Intelligence Service")
models = {}
history = None
model_load_error = None


def load_resources():
    global history, model_load_error
    try:
        if not DATA_PATH.exists():
            raise FileNotFoundError(f"Historical report data not found: {DATA_PATH}")
        frame = pd.read_csv(DATA_PATH)
        frame["Arrival_Date"] = pd.to_datetime(frame["Arrival_Date"], errors="coerce")
        frame = frame[
            (frame["Commodity"] == "Apple")
            & frame["Arrival_Date"].notna()
            & (frame["Modal_Price"] > 0)
            & (frame["Min_Price"] <= frame["Modal_Price"])
            & (frame["Modal_Price"] <= frame["Max_Price"])
        ].copy()
        frame = frame.sort_values(SERIES_KEYS + ["Arrival_Date"]).reset_index(drop=True)
        frame["price"] = frame["Modal_Price"] / 100.0
        frame["month"] = frame["Arrival_Date"].dt.month
        grouped = frame.groupby(SERIES_KEYS, sort=False)
        frame["previous_price"] = grouped["price"].shift(1)
        frame["median_previous_7"] = grouped["price"].transform(
            lambda values: values.shift(1).rolling(7).median()
        )
        frame["days_since_previous_report"] = grouped["Arrival_Date"].diff().dt.days
        history = frame

        for name in ("q10", "q50", "q90"):
            model_path = MODEL_DIR / f"model_{name}.cbm"
            if not model_path.exists():
                raise FileNotFoundError(
                    f"CatBoost artifact not found: {model_path}. Run train_catboost_model.py first."
                )
            model = CatBoostRegressor()
            model.load_model(str(model_path))
            models[name] = model
        model_load_error = None
    except Exception as error:
        models.clear()
        model_load_error = str(error)
        print(f"Pricing resources could not be loaded: {model_load_error}")


load_resources()


class PricePredictionRequest(BaseModel):
    district: str
    market: str
    variety: str
    grade: str
    target_date: Optional[date] = None


def require_resources():
    if history is None or len(models) != 3:
        raise HTTPException(status_code=503, detail=model_load_error or "Pricing model is unavailable")


@app.get("/")
def read_root():
    return {"status": "running", "service": "Mandi Price Intelligence Service"}


@app.get("/options")
def series_options(district: str, variety: str):
    require_resources()
    subset = history[
        (history["District"].str.casefold() == district.strip().casefold())
        & (history["Variety"].str.casefold() == variety.strip().casefold())
    ]
    if subset.empty:
        return {"district": district, "variety": variety, "series": []}

    options = []
    for (market, grade), group in subset.groupby(["Market", "Grade"], sort=True):
        usable = group.dropna(subset=["median_previous_7", "days_since_previous_report"])
        if usable.empty:
            continue
        last_report = usable.iloc[-1]
        options.append({
            "market": str(market),
            "grade": str(grade),
            "reportCount": int(len(group)),
            "lastReportDate": last_report["Arrival_Date"].date().isoformat(),
        })
    options.sort(key=lambda option: (-option["reportCount"], option["market"], option["grade"]))
    return {"district": district, "variety": variety, "series": options}


@app.get("/predictions")
def all_predictions():
    """Return today's prediction for every market/grade series with enough history."""
    require_resources()
    target_date = date.today()
    rows = []
    for keys, group in history.groupby(SERIES_KEYS, sort=True):
        prior = group[group["Arrival_Date"].dt.date < target_date].sort_values("Arrival_Date")
        if len(prior) < 8:
            continue
        district, market, variety, grade = (str(value) for value in keys)
        last_report = prior.iloc[-1]
        previous_seven = prior["price"].tail(7)
        model_input = pd.DataFrame([{
            "District": district,
            "Market": market,
            "Variety": variety,
            "Grade": grade,
            "month": target_date.month,
            "previous_price": float(last_report["price"]),
            "median_previous_7": float(previous_seven.median()),
            "days_since_previous_report": (target_date - last_report["Arrival_Date"].date()).days,
        }], columns=FEATURES)
        try:
            quantiles = [float(models[name].predict(model_input)[0]) for name in ("q10", "q50", "q90")]
        except Exception as error:
            raise HTTPException(status_code=500, detail=f"CatBoost prediction failed: {error}") from error
        low, median, high = sorted(quantiles)
        rows.append({
            "district": district,
            "market": market,
            "variety": variety,
            "grade": grade,
            "targetDate": target_date.isoformat(),
            "prediction": {
                "suggestedMinPrice": round(low, 1),
                "expectedMedianPrice": round(median, 1),
                "suggestedMaxPrice": round(high, 1),
            },
        })
    return {"targetDate": target_date.isoformat(), "count": len(rows), "predictions": rows}


@app.post("/predict")
def predict_price(payload: PricePredictionRequest):
    require_resources()
    target_date = payload.target_date or date.today()
    series = history[
        (history["District"].str.casefold() == payload.district.strip().casefold())
        & (history["Market"].str.casefold() == payload.market.strip().casefold())
        & (history["Variety"].str.casefold() == payload.variety.strip().casefold())
        & (history["Grade"].str.casefold() == payload.grade.strip().casefold())
        & (history["Arrival_Date"].dt.date < target_date)
    ].sort_values("Arrival_Date")
    if len(series) < 8:
        raise HTTPException(
            status_code=404,
            detail="This market, variety, and grade has fewer than eight prior reports; the model needs seven reports of history.",
        )

    last_report = series.iloc[-1]
    previous_seven = series["price"].tail(7)
    model_input = pd.DataFrame([{
        "District": payload.district.strip(),
        "Market": payload.market.strip(),
        "Variety": payload.variety.strip(),
        "Grade": payload.grade.strip(),
        "month": target_date.month,
        "previous_price": float(last_report["price"]),
        "median_previous_7": float(previous_seven.median()),
        "days_since_previous_report": (target_date - last_report["Arrival_Date"].date()).days,
    }], columns=FEATURES)

    try:
        q10 = float(models["q10"].predict(model_input)[0])
        q50 = float(models["q50"].predict(model_input)[0])
        q90 = float(models["q90"].predict(model_input)[0])
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"CatBoost prediction failed: {error}") from error

    low, median, high = sorted((q10, q50, q90))
    return {
        "district": payload.district,
        "market": payload.market,
        "variety": payload.variety,
        "grade": payload.grade,
        "targetDate": target_date.isoformat(),
        "model": "CatBoost quantile regressors",
        "trainingDataThrough": history["Arrival_Date"].max().date().isoformat(),
        "features": {
            "previousPrice": round(float(last_report["price"]), 2),
            "medianPrevious7": round(float(previous_seven.median()), 2),
            "daysSincePreviousReport": (target_date - last_report["Arrival_Date"].date()).days,
            "lastReportDate": last_report["Arrival_Date"].date().isoformat(),
        },
        "prediction": {
            "suggestedMinPrice": round(low, 1),
            "expectedMedianPrice": round(median, 1),
            "suggestedMaxPrice": round(high, 1),
            "confidenceInterval": "q10–q90 model range",
        },
    }
