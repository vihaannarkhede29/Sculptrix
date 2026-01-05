# Sculptrix - 3D Data Sculptor

A fully interactive, futuristic 3D data visualization web application that transforms CSV/JSON datasets into stunning, interactive 3D sculptures.

## Features

### 🎨 **Futuristic Design**
- Sleek black background with neon purple highlights
- Geometric, high-tech UI elements
- Smooth animations and glowing effects
- Modern sans-serif fonts (Orbitron & Exo 2)

### 📊 **Data Import**
- Upload CSV or JSON files
- Scrollable file preview table
- Built-in demo dataset (100 nodes)

### 🎯 **Axes Mapping**
- User-selectable X, Y, Z axes from numeric columns
- Linear or logarithmic scaling options
- Visual axis labels in 3D canvas

### 🎨 **Node Customization**
- **Shapes**: Sphere, Cube, Pyramid, Star
- **Color**: Map numeric or categorical columns to color gradients
- **Size**: Map numeric columns to node radius
- **Glow/Opacity**: Map numeric columns to glow intensity or opacity

### 🔗 **Connections**
- Draw lines between nodes based on:
  - Similarity (distance-based)
  - Category (same category grouping)
  - Threshold (custom criteria)
- Map numeric columns to line thickness
- Optional animated/pulsing connections

### 💡 **Tooltips & Labels**
- Hover tooltips displaying selectable columns
- Optional static labels for key/highlighted nodes

### 🔍 **Filters & Focus**
- Filter nodes by numeric ranges or categories
- Highlight top N nodes by selected metric
- Dynamic filtering with real-time updates

### 🎮 **Canvas Interactions**
- Rotate, zoom, and pan with mouse or touch
- Smooth camera animations
- Orbit controls with damping

### ✨ **Animations**
- Node pulse effects
- Subtle floating movement
- Camera orbit and fly-through options
- Highlight sequences for top nodes

### 📤 **Export Options**
- **Image**: Capture current view as PNG
- **Video**: Record camera orbit animation (WebM)
- **3D Model**: Export as GLTF format

## Getting Started

### Quick Start

1. Open `index.html` in a modern web browser
2. Click "Load Demo Data" to see a sample visualization
3. Or upload your own CSV/JSON file

### File Format

**CSV Format:**
```csv
name,category,value,score,weight
Node 1,A,45.2,850,23.5
Node 2,B,67.8,920,31.2
```

**JSON Format:**
```json
[
  {"name": "Node 1", "category": "A", "value": 45.2, "score": 850, "weight": 23.5},
  {"name": "Node 2", "category": "B", "value": 67.8, "score": 920, "weight": 31.2}
]
```

### Usage Tips

1. **First Steps:**
   - Load your data (CSV/JSON or demo)
   - Select X, Y, Z axes from numeric columns
   - The visualization will automatically update

2. **Customization:**
   - Choose node shapes to match your data type
   - Map columns to color for categorical insights
   - Map columns to size for quantitative emphasis
   - Enable connections to see relationships

3. **Exploration:**
   - Use filters to focus on specific data ranges
   - Highlight top N nodes by any metric
   - Rotate and zoom to explore from different angles

4. **Export:**
   - Use "Export Image" for static captures
   - Use "Export Video" for animated presentations
   - Use "Export 3D Model" for further 3D editing

## Technical Details

### Technologies
- **Three.js** (r160) - 3D rendering engine
- **WebGL** - Hardware-accelerated graphics
- **Vanilla JavaScript** - No frameworks required
- **CSS3** - Modern styling and animations

### Performance
- Optimized for 50-500 nodes
- Efficient connection rendering (max 200 connections)
- Smooth 60fps animations
- Client-side only (no server required)

### Browser Compatibility
- Chrome/Edge (recommended)
- Firefox
- Safari
- Mobile browsers (with touch support)

## File Structure

```
Sculptrix/
├── index.html      # Main HTML structure
├── styles.css      # Futuristic styling
├── app.js          # Core application logic
└── README.md       # This file
```

## Customization

### Theme Colors
Edit CSS variables in `styles.css`:
```css
:root {
    --bg-primary: #000000;
    --accent-primary: #9b59b6;
    --accent-glow: rgba(155, 89, 182, 0.5);
}
```

### Node Shapes
Add custom geometries in `app.js` `createNodes()` method.

### Connection Algorithms
Modify connection logic in `createConnections()` method.

## Troubleshooting

### CDN Issues

If OrbitControls or GLTFExporter fail to load, you can:

1. **Download files locally:**
   - Download `OrbitControls.js` from: https://threejs.org/examples/js/controls/OrbitControls.js
   - Download `GLTFExporter.js` from: https://threejs.org/examples/js/exporters/GLTFExporter.js
   - Place them in the same directory as `index.html`
   - Update the script tags in `index.html` to use local paths

2. **Use alternative CDN:**
   ```html
   <script src="https://unpkg.com/three@0.128.0/examples/js/controls/OrbitControls.js"></script>
   <script src="https://unpkg.com/three@0.128.0/examples/js/exporters/GLTFExporter.js"></script>
   ```

### Performance Issues

- Reduce the number of connections (limited to 200 by default)
- Filter data to show fewer nodes
- Disable animations if needed
- Use logarithmic scaling for better distribution

### Browser Compatibility

- Ensure WebGL is enabled in your browser
- Use Chrome/Edge for best performance
- Mobile devices may have limited performance with large datasets

## License

Free to use and modify for personal and commercial projects.

## Credits

Built with Three.js and modern web technologies.

---

**Transform your data into art. Sculpt your insights in 3D.**

