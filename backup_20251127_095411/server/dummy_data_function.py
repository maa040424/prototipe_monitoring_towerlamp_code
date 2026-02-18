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
