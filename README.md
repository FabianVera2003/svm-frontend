## English ##

# Support Vector Machine with Gurobi

An interactive visualizer for Support Vector Machines (SVM). Click to add points, generate datasets, and solve the optimization problem to find the separating hyperplane with the maximum margin.

**Live demo:** https://svm-frontend.onrender.com/

> The free hosting plan goes to sleep after a period of inactivity, so the first load may take up to a minute.

## Features

- **Hard margin SVM** for linearly separable data.
- **Soft margin SVM** with a penalty parameter `C` for overlapping data.
- Interactive canvas: left click adds a point, right click removes the nearest one.
- Built-in dataset generators (separable and mixed).
- Visualization of the decision regions, margins, support vectors, and slack variables ξ.

## Mathematical model

- **Hard margin:** minimize `‖w‖²` subject to `yᵢ(wᵀxᵢ + b) ≥ 1`.
- **Soft margin:** minimize `‖w‖² + C·Σξᵢ` subject to `yᵢ(wᵀxᵢ + b) ≥ 1 − ξᵢ`, `ξᵢ ≥ 0`.

Both are convex quadratic programs solved with [Gurobi](https://www.gurobi.com/) through `gurobipy`.

## Tech stack

- **Backend:** Python, Flask, NumPy, gurobipy
- **Frontend:** HTML, CSS, JavaScript (canvas)

## Project structure

```
server.py        Flask app and API endpoints
svm.py           SVM models (hard and soft margin) and dataset generators
static/          Frontend (index.html, app.js, styles.css)
requirements.txt Python dependencies
```

## Running locally

Requirements: Python 3.10 to 3.13 recommended.

```bash
pip install -r requirements.txt
python server.py
```

Then open http://127.0.0.1:5000 in your browser.

## API

| Method | Endpoint       | Description                                  |
|--------|----------------|----------------------------------------------|
| POST   | `/api/dataset` | Generates a dataset (`kind`, `n`, `seed`)    |
| POST   | `/api/solve`   | Solves the SVM for the given points and mode |

## Notes on Gurobi licensing

`gurobipy` installs with a restricted license that supports small models only. Larger problems require a full Gurobi license (academic licenses are free for students and researchers).

## Spanish ##

# Máquina de Vectores de Soporte con Gurobi

Visualizador interactivo de Máquinas de Vectores de Soporte (SVM). Haz clic para agregar puntos, genera conjuntos de datos y resuelve el problema de optimización para encontrar el hiperplano separador con el margen máximo.

**Demo en vivo:** https://svm-frontend.onrender.com/

> El plan gratuito de hosting entra en reposo tras un periodo sin uso, así que la primera carga puede tardar hasta un minuto.

## Características

- **SVM de margen duro** para datos linealmente separables.
- **SVM de margen blando** con parámetro de penalización `C` para datos que se solapan.
- Lienzo interactivo: clic izquierdo agrega un punto, clic derecho elimina el más cercano.
- Generadores de datos integrados (separables y mezclados).
- Visualización de las regiones de decisión, los márgenes, los vectores de soporte y las holguras ξ.

## Modelo matemático

- **Margen duro:** minimizar `‖w‖²` sujeto a `yᵢ(wᵀxᵢ + b) ≥ 1`.
- **Margen blando:** minimizar `‖w‖² + C·Σξᵢ` sujeto a `yᵢ(wᵀxᵢ + b) ≥ 1 − ξᵢ`, `ξᵢ ≥ 0`.

Ambos son problemas cuadráticos convexos resueltos con [Gurobi](https://www.gurobi.com/) a través de `gurobipy`.

## Tecnologías

- **Backend:** Python, Flask, NumPy, gurobipy
- **Frontend:** HTML, CSS, JavaScript (canvas)

## Estructura del proyecto

```
server.py        Aplicación Flask y endpoints de la API
svm.py           Modelos SVM (margen duro y blando) y generadores de datos
static/          Frontend (index.html, app.js, styles.css)
requirements.txt Dependencias de Python
```

## Ejecución local

Requisitos: se recomienda Python entre 3.10 y 3.13.

```bash
pip install -r requirements.txt
python server.py
```

Luego abre http://127.0.0.1:5000 en tu navegador.

## API

| Método | Endpoint       | Descripción                                        |
|--------|----------------|----------------------------------------------------|
| POST   | `/api/dataset` | Genera un conjunto de datos (`kind`, `n`, `seed`)  |
| POST   | `/api/solve`   | Resuelve el SVM para los puntos y modo dados       |

## Notas sobre la licencia de Gurobi

`gurobipy` se instala con una licencia restringida que solo admite modelos pequeños. Los problemas más grandes requieren una licencia completa de Gurobi (las licencias académicas son gratuitas para estudiantes e investigadores).
