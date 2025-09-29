from flask import Flask, request, jsonify
from db import get_connection
from flask_cors import CORS   # opcional si tu frontend está en otro dominio

app = Flask(__name__)
CORS(app)  # habilitar CORS

# ---------------------------
# INSERT ENDPOINTS
# ---------------------------

@app.post("/api/ojos")
def insert_ojo():
    data = request.json
    estatus = data.get("estatus", 0)
    conn = get_connection()
    cur = conn.cursor()
    cur.callproc("sp_insert_ojo", [estatus])
    conn.commit()
    cur.close(); conn.close()
    return jsonify({"ok": True, "msg": "Ojo insertado", "estatus": estatus})

@app.post("/api/cejas")
def insert_ceja():
    data = request.json
    estatus = data.get("estatus", 0)
    conn = get_connection()
    cur = conn.cursor()
    cur.callproc("sp_insert_ceja", [estatus])
    conn.commit()
    cur.close(); conn.close()
    return jsonify({"ok": True, "msg": "Ceja insertada", "estatus": estatus})

@app.post("/api/boca")
def insert_boca():
    data = request.json
    estatus = data.get("estatus", 0)
    conn = get_connection()
    cur = conn.cursor()
    cur.callproc("sp_insert_boca", [estatus])
    conn.commit()
    cur.close(); conn.close()
    return jsonify({"ok": True, "msg": "Boca insertada", "estatus": estatus})

# ---------------------------
# COUNT ENDPOINTS
# ---------------------------

@app.get("/api/ojos/count")
def count_ojos():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_count_ojos")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/cejas/count")
def count_cejas():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_count_cejas")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/boca/count")
def count_boca():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_count_boca")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

# ---------------------------
# LAST STATUS ENDPOINTS
# ---------------------------

@app.get("/api/ojos/last")
def last_ojo():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_last_ojo")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/cejas/last")
def last_ceja():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_last_ceja")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/boca/last")
def last_boca():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_last_boca")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

# ---------------------------
# RANGE COUNT ENDPOINTS
# ---------------------------

@app.get("/api/ojos/count-range")
def count_ojos_range():
    start = request.args.get("start")
    end = request.args.get("end")
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_count_ojos_range", [start, end])
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/cejas/count-range")
def count_cejas_range():
    start = request.args.get("start")
    end = request.args.get("end")
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_count_cejas_range", [start, end])
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/boca/count-range")
def count_boca_range():
    start = request.args.get("start")
    end = request.args.get("end")
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_count_boca_range", [start, end])
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

# ---------------------------
# PROMEDIOS DEL DÍA
# ---------------------------

@app.get("/api/ojos/avg-today")
def avg_ojos_today():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_avg_ojos_today")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/cejas/avg-today")
def avg_cejas_today():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_avg_cejas_today")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/boca/avg-today")
def avg_boca_today():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_avg_boca_today")
    for result in cur.stored_results():
        res = result.fetchone()
    cur.close(); conn.close()
    return jsonify(res)
# ---------------------------
# ULTIMOS 5 REGISTROS
# ---------------------------

@app.get("/api/ojos/last5")
def last5_ojos():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_last5_ojos")
    for result in cur.stored_results():
        res = result.fetchall()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/cejas/last5")
def last5_cejas():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_last5_cejas")
    for result in cur.stored_results():
        res = result.fetchall()
    cur.close(); conn.close()
    return jsonify(res)

@app.get("/api/boca/last5")
def last5_boca():
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    cur.callproc("sp_last5_boca")
    for result in cur.stored_results():
        res = result.fetchall()
    cur.close(); conn.close()
    return jsonify(res)

# ---------------------------
# START APP
# ---------------------------

if __name__ == "__main__":
    app.run(debug=True)
