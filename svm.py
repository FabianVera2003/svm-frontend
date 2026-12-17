import numpy as np
import gurobipy as gb
from gurobipy import GRB


def generador_puntos_separados(n, seed=42):
    np.random.seed(seed)
    group1 = np.random.randn(n, 2)
    group2 = np.random.randn(n, 2) + [4, 4]
    X = np.vstack([group1, group2])
    y = np.hstack([np.zeros(n) - 1, np.ones(n)])
    return X, y


def generador_puntos_mezclados(n, seed=42):
    np.random.seed(seed)
    group1 = np.random.randn(n, 2)
    group2 = np.random.randn(n, 2) + [1, 2]
    X = np.vstack([group1, group2])
    y = np.hstack([np.zeros(n) - 1, np.ones(n)])
    return X, y


def SVM_Hard(X, Y):
    numeroPuntos, dimension = X.shape
    model = gb.Model()
    model.setParam("OutputFlag", 0)

    w = model.addMVar(shape=dimension)
    b = model.addVar(lb=-np.inf)

    model.setObjective(w @ w, GRB.MINIMIZE)

    for i in range(numeroPuntos):
        model.addConstr(float(Y[i]) * (X[i] @ w + b) >= 1)

    model.optimize()

    if model.Status != GRB.OPTIMAL:
        return None
    return {"w": w.X, "b": b.X, "obj": model.ObjVal, "xi": None}


def SVM_Soft(X, Y, C=1.0):
    numeroPuntos, dimension = X.shape
    model = gb.Model()
    model.setParam("OutputFlag", 0)

    w = model.addMVar(shape=dimension)
    b = model.addVar(lb=-np.inf)
    xi = model.addMVar(shape=numeroPuntos, lb=0)

    model.setObjective(w @ w + C * xi.sum(), GRB.MINIMIZE)

    for i in range(numeroPuntos):
        model.addConstr(float(Y[i]) * (X[i] @ w + b) >= 1 - xi[i])

    model.optimize()

    if model.Status != GRB.OPTIMAL:
        return None
    return {"w": w.X, "b": b.X, "obj": model.ObjVal, "xi": xi.X}
