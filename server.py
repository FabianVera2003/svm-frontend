import os

import gurobipy as gb
import numpy as np
from flask import Flask, jsonify, request

from svm import SVM_Hard, SVM_Soft, generador_puntos_mezclados, generador_puntos_separados

app = Flask(__name__, static_folder="static", static_url_path="")

SUPPORT_TOL = 1e-4


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.post("/api/dataset")
def dataset():
    body = request.get_json(force=True)
    n = int(body.get("n", 20))
    seed = int(body.get("seed", 42))
    generador = generador_puntos_mezclados if body.get("kind") == "mixed" else generador_puntos_separados
    X, y = generador(n, seed)
    points = [{"x": float(p[0]), "y": float(p[1]), "label": int(l)} for p, l in zip(X, y)]
    return jsonify(points=points)


@app.post("/api/solve")
def solve():
    body = request.get_json(force=True)
    points = body.get("points", [])
    mode = body.get("mode", "hard")
    C = float(body.get("C", 1.0))

    labels = {int(p["label"]) for p in points}
    if len(points) < 2 or labels != {-1, 1}:
        return jsonify(error="Se necesitan puntos de ambos grupos."), 400

    X = np.array([[p["x"], p["y"]] for p in points], dtype=float)
    Y = np.array([p["label"] for p in points], dtype=float)

    try:
        res = SVM_Soft(X, Y, C) if mode == "soft" else SVM_Hard(X, Y)
    except gb.GurobiError as e:
        return jsonify(error=f"Gurobi: {e}"), 500

    if res is None:
        return jsonify(
            status="infeasible",
            message="Los puntos no son linealmente separables: el SVM duro no tiene solución factible. Prueba el modo soft margin.",
        )

    w = np.asarray(res["w"], dtype=float)
    b = float(res["b"])
    f = Y * (X @ w + b)
    xi = np.maximum(0.0, 1.0 - f)
    norm = float(np.linalg.norm(w))

    return jsonify(
        status="optimal",
        mode=mode,
        C=C,
        w=w.tolist(),
        b=b,
        norm=norm,
        margin=(2.0 / norm) if norm > 1e-12 else None,
        objective=float(res["obj"]),
        f=f.tolist(),
        xi=xi.tolist(),
        support=[i for i, v in enumerate(f) if v <= 1 + SUPPORT_TOL],
        misclassified=int(np.sum(f < 0)),
        sumXi=float(xi.sum()),
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
