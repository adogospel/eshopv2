from flask import Flask, request, jsonify, send_from_directory
import sqlite3
import json
import hashlib
import os
import time

app = Flask(__name__, static_folder='public', static_url_path='')

DB_PATH = 'eshop.db'

# ===== Database Setup =====
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()
    
    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT,
        created_at REAL DEFAULT (strftime('%s','now'))
    )''')
    
    c.execute('''CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price REAL NOT NULL,
        image TEXT,
        category TEXT,
        description TEXT,
        stock INTEGER DEFAULT 100,
        badge TEXT
    )''')
    
    c.execute('''CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_email TEXT,
        items TEXT NOT NULL,
        total REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        created_at REAL DEFAULT (strftime('%s','now'))
    )''')
    
    c.execute('''CREATE TABLE IF NOT EXISTS cart (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        product_id INTEGER,
        quantity INTEGER DEFAULT 1,
        FOREIGN KEY(product_id) REFERENCES products(id)
    )''')
    
    c.execute('''CREATE TABLE IF NOT EXISTS views (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER,
        session_id TEXT,
        created_at REAL DEFAULT (strftime('%s','now'))
    )''')
    
    c.execute('''CREATE TABLE IF NOT EXISTS newsletter (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        created_at REAL DEFAULT (strftime('%s','now'))
    )''')
    
    # Seed products
    c.execute('SELECT COUNT(*) FROM products')
    if c.fetchone()[0] == 0:
        products = [
            ('Air Max Pulse', 129.99, 'img/shop1.png', 'shop', 'Iconic comfort meets bold design.', 45, 'NEW'),
            ('React Infinity 2', 119.99, 'img/shop2.png', 'shop', 'Run further, feel better.', 32, 'HOT'),
            ('Pegasus Trail 4', 109.99, 'img/shop3.png', 'shop', 'Built for off-road explorers.', 60, None),
            ('ZoomX Vaporfly', 249.99, 'img/shop4.png', 'shop', 'Race-proven speed technology.', 18, 'PRO'),
            ('Free Run 5.0', 89.99, 'img/shop5.png', 'shop', 'Natural motion, everyday performance.', 75, None),
            ('Structure 25', 99.99, 'img/shop6.png', 'shop', 'Stable support for every stride.', 50, 'SALE'),
            ('Air Force 1 Low', 110.00, 'img/new1.png', 'new', 'The legendary street icon.', 90, 'ICON'),
            ('Heritage Backpack', 75.00, 'img/new2.png', 'new', 'Carry everything you need.', 40, 'NEW'),
            ('Classic Cap', 35.00, 'img/new3.png', 'new', 'Complete your look.', 120, None),
        ]
        c.executemany('INSERT INTO products (name, price, image, category, description, stock, badge) VALUES (?,?,?,?,?,?,?)', products)
    
    conn.commit()
    conn.close()

init_db()

# ===== CORS Headers =====
@app.after_request
def add_cors(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return response

@app.route('/api/<path:path>', methods=['OPTIONS'])
def options(path):
    return jsonify({}), 200

# ===== Static Files =====
@app.route('/')
def index():
    return send_from_directory('public', 'index.html')

# ===== Products API =====
@app.route('/api/products')
def get_products():
    category = request.args.get('category')
    conn = get_db()
    if category:
        rows = conn.execute('SELECT * FROM products WHERE category=?', (category,)).fetchall()
    else:
        rows = conn.execute('SELECT * FROM products').fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

@app.route('/api/products/<int:pid>')
def get_product(pid):
    conn = get_db()
    row = conn.execute('SELECT * FROM products WHERE id=?', (pid,)).fetchone()
    conn.close()
    if row: return jsonify(dict(row))
    return jsonify({'error': 'Not found'}), 404

# ===== Cart API =====
@app.route('/api/cart/<session_id>')
def get_cart(session_id):
    conn = get_db()
    rows = conn.execute('''
        SELECT c.id, c.quantity, p.id as product_id, p.name, p.price, p.image, p.badge
        FROM cart c JOIN products p ON c.product_id = p.id
        WHERE c.session_id = ?
    ''', (session_id,)).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])

@app.route('/api/cart', methods=['POST'])
def add_to_cart():
    data = request.json
    session_id = data.get('session_id')
    product_id = data.get('product_id')
    qty = data.get('quantity', 1)
    
    conn = get_db()
    existing = conn.execute('SELECT * FROM cart WHERE session_id=? AND product_id=?', (session_id, product_id)).fetchone()
    if existing:
        conn.execute('UPDATE cart SET quantity=quantity+? WHERE session_id=? AND product_id=?', (qty, session_id, product_id))
    else:
        conn.execute('INSERT INTO cart (session_id, product_id, quantity) VALUES (?,?,?)', (session_id, product_id, qty))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/cart/<session_id>/<int:cart_id>', methods=['DELETE'])
def remove_from_cart(session_id, cart_id):
    conn = get_db()
    conn.execute('DELETE FROM cart WHERE id=? AND session_id=?', (cart_id, session_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/cart/<session_id>/clear', methods=['DELETE'])
def clear_cart(session_id):
    conn = get_db()
    conn.execute('DELETE FROM cart WHERE session_id=?', (session_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# ===== Orders API =====
@app.route('/api/orders', methods=['POST'])
def create_order():
    data = request.json
    session_id = data.get('session_id')
    email = data.get('email', 'guest')
    
    conn = get_db()
    cart_items = conn.execute('''
        SELECT c.quantity, p.name, p.price
        FROM cart c JOIN products p ON c.product_id = p.id
        WHERE c.session_id = ?
    ''', (session_id,)).fetchall()
    
    if not cart_items:
        conn.close()
        return jsonify({'error': 'Cart is empty'}), 400
    
    items = [dict(i) for i in cart_items]
    total = sum(i['price'] * i['quantity'] for i in items)
    
    conn.execute('INSERT INTO orders (user_email, items, total) VALUES (?,?,?)', 
                 (email, json.dumps(items), total))
    conn.execute('DELETE FROM cart WHERE session_id=?', (session_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True, 'total': total, 'message': 'Order placed successfully!'})

# ===== Newsletter API =====
@app.route('/api/newsletter', methods=['POST'])
def subscribe():
    email = request.json.get('email')
    if not email:
        return jsonify({'error': 'Email required'}), 400
    conn = get_db()
    try:
        conn.execute('INSERT INTO newsletter (email) VALUES (?)', (email,))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Subscribed successfully!'})
    except:
        conn.close()
        return jsonify({'error': 'Already subscribed'}), 400

# ===== Views API =====
@app.route('/api/views', methods=['POST'])
def track_view():
    data = request.json
    product_id = data.get('product_id')
    session_id = data.get('session_id', 'anon')
    conn = get_db()
    conn.execute('INSERT INTO views (product_id, session_id) VALUES (?,?)', (product_id, session_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/stats')
def get_stats():
    conn = get_db()
    orders = conn.execute('SELECT COUNT(*), SUM(total) FROM orders').fetchone()
    views = conn.execute('SELECT COUNT(*) FROM views').fetchone()
    subscribers = conn.execute('SELECT COUNT(*) FROM newsletter').fetchone()
    conn.close()
    return jsonify({
        'orders': orders[0] or 0,
        'revenue': round(orders[1] or 0, 2),
        'views': views[0] or 0,
        'subscribers': subscribers[0] or 0
    })

# ===== Auth API =====
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    email = data.get('email')
    password = hashlib.sha256(data.get('password','').encode()).hexdigest()
    name = data.get('name', '')
    conn = get_db()
    try:
        conn.execute('INSERT INTO users (email, password, name) VALUES (?,?,?)', (email, password, name))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Account created!'})
    except:
        conn.close()
        return jsonify({'error': 'Email already exists'}), 400

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = hashlib.sha256(data.get('password','').encode()).hexdigest()
    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE email=? AND password=?', (email, password)).fetchone()
    conn.close()
    if user:
        return jsonify({'success': True, 'user': {'email': user['email'], 'name': user['name']}})
    return jsonify({'error': 'Invalid credentials'}), 401

if __name__ == '__main__':
    print("🚀 NikeShop Backend running on http://localhost:5000")
    app.run(debug=True, port=5000)
