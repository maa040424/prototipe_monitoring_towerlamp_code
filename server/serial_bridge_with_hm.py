#!/usr/bin/env python3
"""
TLTS Dashboard - Flask Server with Socket.IO
Real-time monitoring system with serial communication
"""

from flask import Flask, render_template, jsonify, request
from flask_socketio import SocketIO, emit
import serial
import threading
import time
import json
from datetime import datetime

# ========================================
# Flask & Socket.IO Setup
# ========================================
app = Flask(__name__, template_folder='../templates', static_folder='../static')
app.config['SECRET_KEY'] = 'tlts-dashboard-secret-2025'
socketio = SocketIO(app, cors_allowed_origins="*")

# ========================================
# Global Variables
# ========================================
serial_port = None
serial_thread = None
serial_running = False
dummy_mode = False

# Sample data storage
tl_data = {}
hm_data = {}
schedules = []
schedule_counter = 1

# ========================================
# Routes - Page Navigation
# ========================================
@app.route('/')
@app.route('/dashboard')
def dashboard():
    """Serve dashboard monitoring page"""
    return render_template('dashboard.html')

@app.route('/tl-list')
def tl_list():
    """Serve TL list page"""
    return render_template('tl_list.html')

@app.route('/schedule')
def schedule_page():
    """Serve schedule management page"""
    return render_template('schedule.html')

@app.route('/login')
def login_page():
    """Serve login page"""
    return render_template('login.html')

# ========================================
# API Routes
# ========================================

@app.route('/api/dummy/toggle', methods=['POST'])
def toggle_dummy():
    """Toggle dummy data mode"""
    global dummy_mode
    data = request.get_json()
    dummy_mode = data.get('enabled', False)
    
    if dummy_mode:
        generate_dummy_data()
    
    return jsonify({
        'success': True,
        'message': f'Dummy mode {"enabled" if dummy_mode else "disabled"}',
        'mode': dummy_mode
    })

@app.route('/api/serial/scan', methods=['GET'])
def scan_serial_ports():
    """Scan and list available serial ports"""
    try:
        import serial.tools.list_ports
        ports = serial.tools.list_ports.comports()
        
        port_list = []
        for port in ports:
            port_list.append({
                'port': port.device,
                'description': port.description,
                'hwid': port.hwid
            })
        
        return jsonify({
            'success': True,
            'ports': port_list,
            'count': len(port_list)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error scanning ports: {str(e)}',
            'ports': []
        })


@app.route('/api/serial/open', methods=['POST'])
def open_serial():
    """Open serial port connection"""
    global serial_port, serial_running, serial_thread
    
    try:
        data = request.get_json()
        port_name = data.get('port', 'COM3')
        
        if serial_port and serial_port.is_open:
            return jsonify({
                'success': False,
                'message': 'Port sudah terbuka'
            })
        
        serial_port = serial.Serial(
            port=port_name,
            baudrate=115200,
            timeout=1
        )
        
        serial_running = True
        serial_thread = threading.Thread(target=read_serial_data, daemon=True)
        serial_thread.start()
        
        socketio.emit('serial_status', {
            'status': 'success',
            'message': f'Port {port_name} berhasil dibuka'
        })
        
        return jsonify({
            'success': True,
            'message': f'Port {port_name} berhasil dibuka'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Gagal membuka port: {str(e)}'
        })

@app.route('/api/serial/close', methods=['POST'])
def close_serial():
    """Close serial port connection"""
    global serial_port, serial_running
    
    try:
        serial_running = False
        
        if serial_port and serial_port.is_open:
            serial_port.close()
        
        socketio.emit('serial_status', {
            'status': 'info',
            'message': 'Port ditutup'
        })
        
        return jsonify({
            'success': True,
            'message': 'Port berhasil ditutup'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Gagal menutup port: {str(e)}'
        })

# ========================================
# Socket.IO Events
# ========================================
@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    print('[OK] Client connected')
    emit('serial_status', {
        'status': 'info',
        'message': 'Connected to server'
    })
    
    # Send initial data
    if tl_data:
        emit('tl_update', list(tl_data.values()))
    if hm_data:
        emit('hm_update', list(hm_data.values()))
    if schedules:
        emit('schedule_update', schedules)

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    print('[INFO] Client disconnected')

@socketio.on('refresh_rx')
def handle_refresh_rx():
    """Handle refresh RX request"""
    print('[REFRESH] RX requested')
    
    # Clear and re-request data
    emit('rx_status', {
        'message': 'Refreshing data...'
    })
    
    # In real implementation, this would send a command to the serial device
    # For now, just re-emit current data
    time.sleep(0.5)
    
    if tl_data:
        emit('tl_update', list(tl_data.values()))
    if hm_data:
        emit('hm_update', list(hm_data.values()))
    
    emit('rx_status', {
        'message': 'Data refreshed'
    })

@socketio.on('get_schedules')
def handle_get_schedules():
    """Send current schedules to client"""
    emit('schedule_update', schedules)

@socketio.on('create_schedule')
def handle_create_schedule(data):
    """Create new schedule"""
    global schedule_counter
    
    schedule = {
        'id': f'SCH{schedule_counter:04d}',
        'tl_id': data['tl_id'],
        'tl_name': data['tl_name'],
        'person': data['person'],
        'start_date': data['start_date'],
        'end_date': data['end_date'],
        'reason': data['reason'],
        'created_at': datetime.now().isoformat()
    }
    
    schedule_counter += 1
    schedules.append(schedule)
    
    # Broadcast to all clients
    socketio.emit('schedule_update', schedules)
    print(f'[SCHEDULE] Created: {schedule["id"]}')

@socketio.on('edit_schedule')
def handle_edit_schedule(data):
    """Edit existing schedule"""
    schedule_id = data['id']
    
    for schedule in schedules:
        if schedule['id'] == schedule_id:
            schedule.update({
                'tl_id': data['tl_id'],
                'tl_name': data['tl_name'],
                'person': data['person'],
                'start_date': data['start_date'],
                'end_date': data['end_date'],
                'reason': data['reason'],
                'updated_at': datetime.now().isoformat()
            })
            break
    
    # Broadcast to all clients
    socketio.emit('schedule_update', schedules)
    print(f'[SCHEDULE] Updated: {schedule_id}')

@socketio.on('delete_schedule')
def handle_delete_schedule(data):
    """Delete schedule"""
    global schedules
    schedule_id = data['id']
    
    schedules = [s for s in schedules if s['id'] != schedule_id]
    
    # Broadcast to all clients
    socketio.emit('schedule_update', schedules)
    print(f'[SCHEDULE] Deleted: {schedule_id}')

# ========================================
# Serial Communication
# ========================================
def read_serial_data():
    """Read and parse serial data continuously"""
    global serial_running
    
    print('[SERIAL] Reading thread started')
    
    while serial_running:
        try:
            if serial_port and serial_port.is_open and serial_port.in_waiting:
                line = serial_port.readline().decode('utf-8').strip()
                
                if line:
                    parse_telemetry(line)
            
            time.sleep(0.1)
            
        except Exception as e:
            print(f'[ERROR] Serial read error: {e}')
            time.sleep(1)
    
    print('[SERIAL] Reading thread stopped')

def parse_telemetry(line):
    """Parse telemetry data from serial line"""
    try:
        # Expected format: TL_ID|STATUS|HM|FUEL|GPS|LEVEL
        # Example: TL001|ON|3600|75%|-6.2088,106.8456|0
        
        parts = line.split('|')
        if len(parts) < 4:
            return
        
        tl_id = parts[0]
        status = parts[1]
        hm = int(parts[2]) if parts[2].isdigit() else 0
        fuel = parts[3]
        gps = parts[4] if len(parts) > 4 else None
        level = int(parts[5]) if len(parts) > 5 and parts[5].isdigit() else 0
        
        # Create TL data object
        tl = {
            'id': tl_id,
            'name': f'Tower Light {tl_id}',
            'status': status,
            'hm': hm,
            'fuel': fuel,
            'gps': gps,
            'level': level,
            'isDummy': False
        }
        
        # Update storage
        tl_data[tl_id] = tl
        
        # Check if HM > 4000 for priority list
        if hm >= 4000:
            hm_data[tl_id] = tl.copy()
        elif tl_id in hm_data:
            del hm_data[tl_id]
        
        # Broadcast updates
        socketio.emit('tl_update', tl)
        
        if tl_id in hm_data:
            socketio.emit('hm_update', hm_data[tl_id])
        
    except Exception as e:
        print(f'[ERROR] Parse error: {e}')

# ========================================
# Dummy Data Generation
# ========================================
def generate_dummy_data():
    """Generate dummy TL and HM data for testing"""
    global tl_data, hm_data
    
    import random
    
    # PS2 Game character names for Tower Lamps (50 characters)
    ps2_characters = [
        'Kratos', 'Cloud', 'Ratchet', 'Jak', 'Sora',
        'Solid Snake', 'Dante', 'Sly Cooper', 'Tidus', 'Auron',
        'Yuna', 'Spyro', 'Crash Bandicoot', 'Rayman', 'Leon Kennedy',
        'Sonic', 'Vivi', 'Squall', 'Zidane', 'Rikku',
        'Vincent', 'Sephiroth', 'Ryu', 'Ken', 'Chun-Li',
        'Heihachi', 'Kazuya', 'Jin', 'Ryu Hayabusa', 'Strider',
        'Zero', 'X', 'Mega Man', 'Viewtiful Joe', 'Okami',
        'Amaterasu', 'Ezio', 'Altair', 'Lara Croft', 'Link',
        'Zelda', 'Ganondorf', 'Mario', 'Luigi', 'Peach',
        'Bowser', 'Donkey Kong', 'Yoshi', 'Kirby', 'Pikachu'
    ]
    
    # Generate 50 dummy TL entries
    for i in range(1, 51):
        tl_id = f'TL{i:03d}'
        hm_value = random.randint(1000, 6000)
        
        tl = {
            'id': tl_id,
            'name': f'Tower Lamp {ps2_characters[i-1]}',
            'status': random.choice(['ON', 'OFF']),
            'hm': hm_value,
            'fuel': f'{random.randint(30, 100)}%',
            'gps': f'{-6.2 + random.random()*0.1:.4f},{106.8 + random.random()*0.1:.4f}',
            'level': random.randint(0, 3),
            'isDummy': True
        }
        
        tl_data[tl_id] = tl
        
        # Add to HM if >= 4000
        if hm_value >= 4000:
            hm_data[tl_id] = tl.copy()
    
    # Broadcast updates
    socketio.emit('tl_update', list(tl_data.values()))
    socketio.emit('hm_update', list(hm_data.values()))
    
    print(f'[DUMMY] Generated {len(tl_data)} TL entries, {len(hm_data)} in HM priority')

# ========================================
# Main Entry Point
# ========================================
if __name__ == '__main__':
    print('=' * 50)
    print('TLTS Dashboard Server Starting...')
    print('=' * 50)
    print('Dashboard: http://localhost:5000')
    print('Socket.IO: Enabled')
    print('=' * 50)
    
    # Generate some initial dummy data for demo
    print('[DEBUG] Generating initial dummy data...')
    generate_dummy_data()
    
    socketio.run(app, host='0.0.0.0', port=5000, debug=True, allow_unsafe_werkzeug=True)
