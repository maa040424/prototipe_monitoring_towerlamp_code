# TLTS Dashboard - Modern Monitoring System

![TLTS Dashboard](https://img.shields.io/badge/TLTS-Dashboard-purple?style=for-the-badge)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.2-7952B3?style=flat&logo=bootstrap)
![Flask](https://img.shields.io/badge/Flask-3.0-000000?style=flat&logo=flask)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.6.1-010101?style=flat&logo=socketdotio)

Modern, vibrant dashboard untuk monitoring TLTS (Tower Light) dengan glassmorphism design, real-time updates via Socket.IO, dan serial communication.

## ✨ Features

### 🎨 Design
- **Glassmorphism Effects** - Backdrop blur dan transparency
- **Vibrant Gradients** - Colorful gradient backgrounds
- **Smooth Animations** - Fade-in, hover effects, transitions
- **Responsive Layout** - Mobile, tablet, desktop optimized
- **Custom Scrollbar** - Gradient purple scrollbar

### ⚡ Functionality
- **Real-time Updates** - Socket.IO untuk data live
- **HM Monitoring** - Hour meter tracking dengan format Indonesia
- **Fuel Level Tracking** - Monitoring level bahan bakar
- **GPS Integration** - Link ke Google Maps
- **Schedule Management** - CRUD untuk jadwal maintenance/refill
- **Serial Communication** - Read telemetry dari serial port
- **Dummy Data Mode** - Testing tanpa hardware
- **Search/Filter** - Cari TL by name atau ID

## 🚀 Quick Start

### 1. Install Dependencies

```bash
# Install Python dependencies
pip install -r requirements.txt
```

### 2. Start Server

```bash
# Navigate to server directory
cd TLTS_Web/server

# Run Flask server
python serial_bridge_with_hm.py
```

### 3. Open Dashboard

Buka browser dan navigasi ke:
```
http://localhost:5000
```

## 📂 Project Structure

```
TLTS_Web/
├── static/
│   ├── vendor/
│   │   ├── bootstrap/         # Bootstrap 5.3.2 (local)
│   │   │   ├── bootstrap.min.css
│   │   │   └── bootstrap.bundle.min.js
│   │   └── bootstrap-icons/   # Bootstrap Icons 1.11.1 (local)
│   │       ├── bootstrap-icons.css
│   │       └── fonts/
│   ├── css/
│   │   └── style.css         # Custom design system
│   └── js/
│       └── app.js            # Application logic
├── templates/
│   └── index_refresh_hm.html # Main dashboard template
├── server/
│   └── serial_bridge_with_hm.py # Flask + Socket.IO server
└── requirements.txt          # Python dependencies
```

## 🎨 Design System

### Color Palette (Gradients)
```css
--primary-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
--success-gradient: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
--danger-gradient: linear-gradient(135deg, #ee0979 0%, #ff6a00 100%);
--info-gradient: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
--warning-gradient: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
```

### Typography
- **Font Family**: Inter (Google Fonts)
- **Weights**: 400, 500, 600, 700, 800
- **Navbar Brand**: 1.5rem, weight 800
- **Card Headers**: 1.1rem, weight 700

### Shadows
```css
--shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.1);
--shadow-md: 0 4px 16px rgba(0, 0, 0, 0.15);
--shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.2);
--shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.25);
```

## 🔌 Serial Communication

### Telemetry Format
Data dari serial port harus dalam format:
```
TL_ID|STATUS|HM|FUEL|GPS|LEVEL
```

**Example:**
```
TL001|ON|3600|75%|-6.2088,106.8456|0
```

### Field Descriptions
- **TL_ID**: Unique identifier (e.g., TL001)
- **STATUS**: ON/OFF
- **HM**: Hour meter dalam detik
- **FUEL**: Level bahan bakar (e.g., 75%)
- **GPS**: Koordinat latitude,longitude
- **LEVEL**: Priority level 0-3

## 📡 Socket.IO Events

### Client → Server
- `refresh_rx` - Reset/refresh telemetry
- `get_schedules` - Request current schedules
- `create_schedule` - Add new schedule
- `edit_schedule` - Update schedule
- `delete_schedule` - Remove schedule

### Server → Client
- `tl_update` - TL data updates
- `hm_update` - HM priority data
- `schedule_update` - Schedule changes
- `rx_status` - RX status updates
- `serial_status` - Port connection status

## 🎯 Usage Guide

### 1. Serial Port Setup
1. Masukkan nama port (e.g., COM3)
2. Klik **Open** untuk buka koneksi
3. Data akan otomatis stream ke dashboard

### 2. Dummy Data Mode
Toggle **"Tampilkan Dummy Data"** untuk generate sample data tanpa serial device.

### 3. Client Override
Toggle **"Tampilkan Dummy (Client Override)"** untuk filter dummy data di client-side.

### 4. Create Schedule
1. Klik **"Buat Schedule Baru"**
2. Isi form (TL ID, nama, person, dates, reason)
3. Klik **Simpan**

### 5. Edit/Delete Schedule
- Klik icon **pencil** untuk edit
- Klik icon **trash** untuk delete (dengan confirmation)

## 📱 Responsive Breakpoints

- **Desktop** (≥ 992px): Full layout, 4 columns HM, 3/1 TL/Schedule
- **Tablet** (768px - 991px): 2 columns, collapsible navbar
- **Mobile** (< 768px): 1 column, hamburger menu

## 🛠️ Customization

### Changing Colors
Edit CSS variables di `static/css/style.css`:
```css
:root {
  --primary-gradient: your-gradient-here;
}
```

### Adding TL Fields
1. Update telemetry parsing di `server/serial_bridge_with_hm.py`
2. Modify card template di `static/js/app.js`

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Windows - kill process on port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Bootstrap Not Loading
Pastikan semua files di `static/vendor/` sudah terdownload dengan benar.

### Socket.IO Connection Failed
1. Check server running di port 5000
2. Check browser console untuk errors
3. Verify firewall tidak block koneksi

## 📄 License

© 2025 TLTS Dashboard - Advanced Monitoring System

## 🙏 Credits

- **Bootstrap 5.3.2** - UI Framework
- **Bootstrap Icons 1.11.1** - Icon library
- **Socket.IO 4.6.1** - Real-time communication
- **Flask 3.0** - Python web framework
- **Google Fonts (Inter)** - Typography
