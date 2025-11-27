import sqlite3
from datetime import datetime
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)
DB_NAME = "tasks.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    
    # Create tables if they don't exist
    c.execute('''CREATE TABLE IF NOT EXISTS tasks
                 (id INTEGER PRIMARY KEY AUTOINCREMENT, 
                  title TEXT NOT NULL, 
                  week TEXT NOT NULL,
                  employee TEXT,
                  project TEXT,
                  start_date TEXT,
                  end_date TEXT,
                  completion INTEGER NOT NULL,
                  is_active BOOLEAN NOT NULL DEFAULT 1)''')
    
    # Add is_active column if it doesn't exist (migration)
    try:
        c.execute("ALTER TABLE tasks ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1")
    except sqlite3.OperationalError:
        pass # Column already exists
                  
    c.execute('''CREATE TABLE IF NOT EXISTS task_history
                 (id INTEGER PRIMARY KEY AUTOINCREMENT,
                  task_id INTEGER NOT NULL,
                  completion INTEGER NOT NULL,
                  timestamp TEXT NOT NULL,
                  FOREIGN KEY(task_id) REFERENCES tasks(id))''')

    c.execute('''CREATE TABLE IF NOT EXISTS employees
                 (id INTEGER PRIMARY KEY AUTOINCREMENT,
                  name TEXT NOT NULL UNIQUE,
                  is_active BOOLEAN NOT NULL DEFAULT 1)''')

    c.execute('''CREATE TABLE IF NOT EXISTS projects
                 (id INTEGER PRIMARY KEY AUTOINCREMENT,
                  name TEXT NOT NULL UNIQUE,
                  is_active BOOLEAN NOT NULL DEFAULT 1)''')

    # Seed default data if empty
    c.execute("SELECT count(*) FROM employees")
    if c.fetchone()[0] == 0:
        default_employees = ['Alice Johnson', 'Bob Smith', 'Charlie Brown', 'Diana Prince', 'Evan Wright']
        c.executemany("INSERT INTO employees (name) VALUES (?)", [(e,) for e in default_employees])

    c.execute("SELECT count(*) FROM projects")
    if c.fetchone()[0] == 0:
        default_projects = ['Website Redesign', 'Mobile App', 'Internal Tools', 'Marketing Campaign']
        c.executemany("INSERT INTO projects (name) VALUES (?)", [(p,) for p in default_projects])

    conn.commit()
    conn.close()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/analytics')
def analytics():
    return render_template('analytics.html')

# --- Task Routes ---

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM tasks WHERE is_active = 1 ORDER BY id DESC")
    rows = c.fetchall()
    tasks = [dict(row) for row in rows]
    
    for task in tasks:
        c.execute("SELECT completion, timestamp FROM task_history WHERE task_id = ? ORDER BY timestamp DESC", (task['id'],))
        task['history'] = [dict(row) for row in c.fetchall()]
        
    conn.close()
    return jsonify(tasks)

@app.route('/api/tasks', methods=['POST'])
def add_task():
    data = request.json
    title = data.get('title')
    employee = data.get('employee')
    project = data.get('project')
    start_date = data.get('start_date')
    end_date = data.get('end_date')
    completion = data.get('completion')
    
    if not title or not start_date:
        return jsonify({'error': 'Missing data'}), 400
        
    try:
        dt = datetime.strptime(start_date, '%Y-%m-%d')
        year, week_num, _ = dt.isocalendar()
        week = f"{year}-W{week_num:02d}"
    except ValueError:
        return jsonify({'error': 'Invalid date format'}), 400
        
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("INSERT INTO tasks (title, week, employee, project, start_date, end_date, completion, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)", 
              (title, week, employee, project, start_date, end_date, completion))
    new_id = c.lastrowid
    
    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    c.execute("INSERT INTO task_history (task_id, completion, timestamp) VALUES (?, ?, ?)", 
              (new_id, completion, timestamp))
              
    conn.commit()
    conn.close()
    return jsonify({
        'id': new_id, 
        'title': title, 
        'week': week, 
        'employee': employee,
        'project': project,
        'start_date': start_date,
        'end_date': end_date,
        'completion': completion,
        'is_active': 1,
        'history': [{'completion': completion, 'timestamp': timestamp}]
    }), 201

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.json
    
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    
    if 'completion' in data:
        completion = data.get('completion')
        c.execute("UPDATE tasks SET completion = ? WHERE id = ?", (completion, task_id))
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        c.execute("INSERT INTO task_history (task_id, completion, timestamp) VALUES (?, ?, ?)", 
                  (task_id, completion, timestamp))
    
    if 'is_active' in data:
        is_active = data.get('is_active')
        c.execute("UPDATE tasks SET is_active = ? WHERE id = ?", (is_active, task_id))
        
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    # Hard delete (permanent)
    c.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    # Also delete history
    c.execute("DELETE FROM task_history WHERE task_id = ?", (task_id,))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

# --- Management Routes ---

@app.route('/api/employees', methods=['GET'])
def get_employees():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM employees ORDER BY name")
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])

@app.route('/api/employees', methods=['POST'])
def add_employee():
    data = request.json
    name = data.get('name')
    if not name:
        return jsonify({'error': 'Name is required'}), 400
    
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    try:
        c.execute("INSERT INTO employees (name) VALUES (?)", (name,))
        conn.commit()
        new_id = c.lastrowid
        return jsonify({'id': new_id, 'name': name, 'is_active': 1}), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Employee already exists'}), 400
    finally:
        conn.close()

@app.route('/api/employees/<int:emp_id>', methods=['PUT'])
def update_employee(emp_id):
    data = request.json
    is_active = data.get('is_active')
    
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("UPDATE employees SET is_active = ? WHERE id = ?", (is_active, emp_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

@app.route('/api/projects', methods=['GET'])
def get_projects():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM projects ORDER BY name")
    rows = c.fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])

@app.route('/api/projects', methods=['POST'])
def add_project():
    data = request.json
    name = data.get('name')
    if not name:
        return jsonify({'error': 'Name is required'}), 400
    
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    try:
        c.execute("INSERT INTO projects (name) VALUES (?)", (name,))
        conn.commit()
        new_id = c.lastrowid
        return jsonify({'id': new_id, 'name': name, 'is_active': 1}), 201
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Project already exists'}), 400
    finally:
        conn.close()

@app.route('/api/projects/<int:proj_id>', methods=['PUT'])
def update_project(proj_id):
    data = request.json
    is_active = data.get('is_active')
    
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("UPDATE projects SET is_active = ? WHERE id = ?", (is_active, proj_id))
    conn.commit()
    conn.close()
    return jsonify({'success': True})

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)
