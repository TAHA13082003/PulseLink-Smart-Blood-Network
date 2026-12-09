def average(series):
    return sum(series[-3:]) / 3

def trend(series):
    from sklearn.linear_model import LinearRegression
    model = LinearRegression().fit([[i] for i in range(len(series))], series)
    return max(0.0, float(model.predict([[len(series)]])[0]))

def best(series):
    """Backtest on the last two windows; return (name, forecast, mean absolute error)."""
    results = []
    for name, fn in (("moving_average", average), ("linear_trend", trend)):
        try:
            mae = sum(abs(fn(series[:-k]) - series[-k]) for k in (1, 2)) / 2
            results.append((mae, name, fn(series)))
        except ImportError:
            pass
    mae, name, value = min(results)
    return name, round(value, 1), round(mae, 2)
