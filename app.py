from flask import Flask, render_template, request, jsonify
import numpy as np
from CoolProp.CoolProp import PropsSI as PS

app = Flask(__name__)
F, ATM, KCAL, CP = "Ammonia", 101325.0, 859.845, 4.186  # CP eau kJ/kg.K ; 1 kW = 859.845 kcal/h

# Valeurs DWSIM (Abstract_2.pdf)
DW = dict(
    T={"1": 20, "2": 9.99996, "3": 9.99996, "4": 10.077, "1A": 20},
    P={"1": 8.43441, "2": 6.05127, "3": 6.05127, "4": 8.43441, "1A": 8.43441},
    x={"1": 1, "2": .9847, "3": 0, "4": 0, "1A": 1},
    Tw={"Eau surface sortie": 23.4342, "Eau profonde sortie": 7.04328},
    W={"Turbine (E1)": 27695.64 / KCAL, "Pompe (E4)": 444.33 / KCAL})

def simulate(p):
    Th, Tc, m = p["Th"] + 273.15, p["Tc"] + 273.15, p["m"] / 1000
    Ph, Pl = PS("P", "T", Th, "Q", 1, F), PS("P", "T", Tc, "Q", 1, F)
    h1, s1 = PS("H", "T", Th, "Q", 1, F), PS("S", "T", Th, "Q", 1, F)
    h2 = h1 - p["et"] * (h1 - PS("H", "P", Pl, "S", s1, F))
    x2 = PS("Q", "H", h2, "P", Pl, F)
    x2 = x2 if 0 <= x2 <= 1 else 1.0
    h3, v3 = PS("H", "T", Tc, "Q", 0, F), 1 / PS("D", "T", Tc, "Q", 0, F)
    h4 = h3 + v3 * (Ph - Pl) / p["ep"]
    T = {"1": Th, "2": PS("T", "H", h2, "P", Pl, F), "3": Tc, "4": PS("T", "H", h4, "P", Ph, F), "1A": Th}
    Pr = {"1": Ph, "2": Pl, "3": Pl, "4": Ph, "1A": Ph}
    X = {"1": 1, "2": x2, "3": 0, "4": 0, "1A": 1}
    Wt, Wp, Qc, Qb = m * (h1 - h2) / 1e3, m * (h4 - h3) / 1e3, m * (h2 - h3) / 1e3, m * (h1 - h4) / 1e3
    Tw = {"Eau surface sortie": p["Tsi"] - Qb / (p["msw"] / 1000 * CP),
          "Eau profonde sortie": p["Tdi"] + Qc / (p["mdw"] / 1000 * CP)}
    py = dict(T={k: v - 273.15 for k, v in T.items()}, P={k: v / ATM for k, v in Pr.items()}, x=X, Tw=Tw,
              W={"Turbine (E1)": Wt, "Pompe (E4)": Wp})
    cmp = []
    for kind in py:
        for k in py[kind]:
            a, b = DW[kind][k], py[kind][k]
            if kind in ("T", "Tw"): a, b = a + 273.15, b + 273.15  # écart relatif en K
            err = float(np.round(100 * (b - a) / a, 3)) if abs(a) > 1e-9 else 0.0
            cmp.append(dict(n=(f"{'T' if kind=='T' else 'P' if kind=='P' else 'x' if kind=='x' else ''} flux {k}".strip() if kind in "TPx" else k),
                            k="T" if kind in ("T", "Tw") else kind, dw=DW[kind][k], py=py[kind][k], err=err))
    return dict(py=py, m=p["m"], Qc=Qc, Qb=Qb, Wt=Wt, Wp=Wp, eta=100 * (Wt - Wp) / Qb, cmp=cmp)

@app.route("/")
def index(): return render_template("index.html")

@app.route("/api/simulate", methods=["POST"])
def api():
    try:
        p = {k: float(str(v).replace(",", ".")) for k, v in request.get_json(force=True).items()}
        p["et"], p["ep"] = p["et"] / 100, p["ep"] / 100
        if not (0 < p["et"] <= 1 and 0 < p["ep"] <= 1): raise ValueError("η doit être entre 0 et 100 %")
        if p["Th"] <= p["Tc"]: raise ValueError("T chaude doit être > T froide")
        if min(p["m"], p["msw"], p["mdw"]) <= 0: raise ValueError("Les débits doivent être > 0")
        return jsonify(simulate(p))
    except Exception as e:
        return jsonify(error=str(e)), 400

if __name__ == "__main__": app.run(debug=True)
