"""Load and prepare the available all-India apple mandi price history."""

from pathlib import Path

import pandas as pd


BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
HISTORICAL_COLUMNS = [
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
SERIES_KEYS = ["District", "Market", "Variety", "Grade"]


def load_price_history():
    """Combine the available annual parquet files and the Himachal CSV source."""
    frames = []
    parquet_paths = sorted(DATA_DIR.glob("mandi_daily_*.parquet"))
    for path in parquet_paths:
        frames.append(pd.read_parquet(path, columns=HISTORICAL_COLUMNS))

    himachal_path = DATA_DIR / "himachal_model_schema_prices_2022_2025.csv"
    if himachal_path.exists():
        frames.append(pd.read_csv(himachal_path, usecols=HISTORICAL_COLUMNS))

    if not frames:
        raise FileNotFoundError(f"No supported price data found in {DATA_DIR}")

    frame = pd.concat(frames, ignore_index=True)
    frame["Arrival_Date"] = pd.to_datetime(frame["Arrival_Date"], errors="coerce")
    for column in ("Min_Price", "Modal_Price", "Max_Price"):
        frame[column] = pd.to_numeric(frame[column], errors="coerce")

    frame = frame[
        (frame["Commodity"].astype(str).str.casefold() == "apple")
        & frame["Arrival_Date"].notna()
        & (frame["Modal_Price"] > 0)
        & (frame["Min_Price"] > 0)
        & (frame["Max_Price"] > 0)
        & (frame["Min_Price"] <= frame["Modal_Price"])
        & (frame["Modal_Price"] <= frame["Max_Price"])
    ].copy()
    for column in SERIES_KEYS:
        frame = frame[frame[column].notna() & frame[column].astype(str).str.strip().ne("")]

    frame = frame.drop_duplicates(SERIES_KEYS + ["Arrival_Date"], keep="last")
    frame = frame.sort_values(SERIES_KEYS + ["Arrival_Date"]).reset_index(drop=True)
    frame["price"] = frame["Modal_Price"] / 100.0  # Source prices are INR/quintal.
    frame["month"] = frame["Arrival_Date"].dt.month

    grouped = frame.groupby(SERIES_KEYS, sort=False)
    frame["previous_price"] = grouped["price"].shift(1)
    frame["median_previous_7"] = grouped["price"].transform(
        lambda values: values.shift(1).rolling(7).median()
    )
    frame["days_since_previous_report"] = grouped["Arrival_Date"].diff().dt.days
    return frame
