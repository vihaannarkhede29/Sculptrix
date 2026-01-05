// Sculptrix - 3D Data Sculptor Application
class SculptrixApp {
    constructor() {
        this.data = null;
        this.columns = [];
        this.numericColumns = [];
        this.categoricalColumns = [];
        this.dateColumns = [];
        
        // Three.js setup
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        // Visualization objects
        this.nodes = [];
        this.nodeMeshes = [];
        this.connections = [];
        this.connectionLines = [];
        this.axisLabels = [];
        this.axisLines = [];
        this.gizmo = null;
        this.logoOverlay = null;
        this.logoCanvas = null;
        
        // Configuration
        this.config = {
            xAxis: null,
            yAxis: null,
            zAxis: null,
            xLogScale: false,
            yLogScale: false,
            zLogScale: false,
            nodeShape: 'sphere',
            colorMapping: null,
            sizeMapping: null,
            glowMapping: null,
            showConnections: false,
            connectionType: 'similarity',
            lineWidth: 1.0,
            lineColor: '#9b59b6',
            lineColorMapping: null,
            lineThicknessMapping: null,
            animateConnections: false,
            showTooltips: true,
            showLabels: false,
            filterColumn: null,
            filterMin: null,
            filterMax: null,
            topN: 10,
            topNColumn: null,
            numericFilters: {},
            categoricalFilters: {},
            dateFilters: {},
            showPatternHints: false
        };
        
        // Animation
        this.animationId = null;
        this.connectionAnimationTime = 0;
        
        // Tooltip
        this.tooltipElement = document.getElementById('tooltip');
        this.hoveredNode = null;
        
        // Cinematic video generation
        this.cinematicMode = false;
        this.cinematicSequence = null;
        this.cinematicTime = 0;
        this.cameraKeyframes = [];
        this.highlightedNodes = new Set();
        this.patternOverlays = [];
        this.videoRecorder = null;
        this.videoChunks = [];
        
        this.init();
    }
    
    init() {
        this.setupThreeJS();
        this.setupEventListeners();
        this.initializeUI();
        // Automatically load demo data on startup
        this.loadDemoData();
        this.animate();
    }
    
    initializeUI() {
        // Set initial display values
        document.getElementById('lineWidthValue').textContent = this.config.lineWidth.toFixed(1);
        document.getElementById('lineColorValue').textContent = this.config.lineColor;
    }
    
    setupThreeJS() {
        const container = document.getElementById('canvasContainer');
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000000);
        this.scene.fog = new THREE.Fog(0x000000, 50, 200);
        
        // Camera
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.set(0, 0, 50);
        
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ 
            canvas: document.getElementById('canvas'),
            antialias: true 
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        
        // Controls
        if (typeof THREE.OrbitControls === 'undefined') {
            console.error('OrbitControls not loaded. Please ensure the OrbitControls script is included.');
            // Create a simple fallback camera control
            this.controls = {
                update: () => {},
                reset: () => {
                    this.camera.position.set(0, 0, 50);
                    this.camera.lookAt(0, 0, 0);
                },
                enableDamping: false,
                dampingFactor: 0.05,
                minDistance: 10,
                maxDistance: 200
            };
        } else {
            this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.05;
            this.controls.minDistance = 10;
            this.controls.maxDistance = 200;
            // Enable touch controls for mobile
            this.controls.enablePan = true;
            this.controls.enableZoom = true;
            this.controls.enableRotate = true;
        }
        
        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambientLight);
        
        const pointLight1 = new THREE.PointLight(0x9b59b6, 1, 100);
        pointLight1.position.set(20, 20, 20);
        this.scene.add(pointLight1);
        
        const pointLight2 = new THREE.PointLight(0x9b59b6, 0.5, 100);
        pointLight2.position.set(-20, -20, -20);
        this.scene.add(pointLight2);
        
        // Custom axes with labels (will be created when data is loaded)
        this.createAxes();
        
        // Grid helper
        const gridHelper = new THREE.GridHelper(100, 20, 0x333333, 0x222222);
        this.scene.add(gridHelper);
        
        // Create gizmo
        this.createGizmo();
        
        // Raycaster for mouse interaction
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        // Setup logo overlay
        this.setupLogoOverlay();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            const width = container.clientWidth;
            const height = container.clientHeight;
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
            this.updateLogoOverlay();
        });
    }
    
    setupLogoOverlay() {
        const logoCanvas = document.getElementById('logoOverlay');
        if (!logoCanvas) return;
        
        this.logoOverlay = logoCanvas;
        const container = document.getElementById('canvasContainer');
        this.logoOverlay.width = container.clientWidth;
        this.logoOverlay.height = container.clientHeight;
        this.logoCanvas = this.createLogoCanvas();
        this.updateLogoOverlay();
    }
    
    updateLogoOverlay() {
        if (!this.logoOverlay || !this.logoCanvas) return;
        
        const ctx = this.logoOverlay.getContext('2d');
        ctx.clearRect(0, 0, this.logoOverlay.width, this.logoOverlay.height);
        
        // Draw logo in bottom-right corner
        const logoSize = Math.min(this.logoOverlay.width * 0.15, 200);
        const logoX = this.logoOverlay.width - logoSize - 20;
        const logoY = this.logoOverlay.height - logoSize * 0.3 - 20;
        ctx.drawImage(this.logoCanvas, logoX, logoY, logoSize, logoSize * 0.3);
    }
    
    setupEventListeners() {
        // File upload
        document.getElementById('uploadBtn').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFileUpload(e.target.files[0]);
        });
        
        // Demo data
        document.getElementById('demoBtn').addEventListener('click', () => {
            this.loadDemoData();
        });
        
        // Paste CSV data
        document.getElementById('pasteBtn').addEventListener('click', () => {
            this.handlePasteCSV();
        });
        
        // Allow Enter+Ctrl/Cmd to submit pasted data
        document.getElementById('csvPasteArea').addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                this.handlePasteCSV();
            }
        });
        
        // Axes mapping
        ['x', 'y', 'z'].forEach(axis => {
            document.getElementById(`${axis}AxisSelect`).addEventListener('change', (e) => {
                this.config[`${axis}Axis`] = e.target.value;
                this.updateAxisLabels();
                this.updateVisualization();
            });
            
            document.getElementById(`${axis}LogScale`).addEventListener('change', (e) => {
                this.config[`${axis}LogScale`] = e.target.checked;
                this.updateVisualization();
            });
        });
        
        // Pattern hints
        document.getElementById('showPatternHints').addEventListener('change', (e) => {
            this.config.showPatternHints = e.target.checked;
            this.updateVisualization();
        });
        
        // Cinematic video generation
        document.getElementById('generateCinematicBtn').addEventListener('click', () => {
            this.generateCinematicVideo();
        });
        
        document.getElementById('cinematicVideoBtn').addEventListener('click', () => {
            this.generateCinematicVideo();
        });
        
        // Node customization
        document.getElementById('nodeShapeSelect').addEventListener('change', (e) => {
            this.config.nodeShape = e.target.value;
            this.updateVisualization();
        });
        
        document.getElementById('colorMappingSelect').addEventListener('change', (e) => {
            this.config.colorMapping = e.target.value === 'none' ? null : e.target.value;
            this.updateVisualization();
        });
        
        document.getElementById('sizeMappingSelect').addEventListener('change', (e) => {
            this.config.sizeMapping = e.target.value === 'none' ? null : e.target.value;
            this.updateVisualization();
        });
        
        document.getElementById('glowMappingSelect').addEventListener('change', (e) => {
            this.config.glowMapping = e.target.value === 'none' ? null : e.target.value;
            this.updateVisualization();
        });
        
        // Connections
        document.getElementById('showConnections').addEventListener('change', (e) => {
            this.config.showConnections = e.target.checked;
            document.getElementById('connectionControls').style.display = 
                e.target.checked ? 'block' : 'none';
            this.updateVisualization();
        });
        
        document.getElementById('connectionTypeSelect').addEventListener('change', (e) => {
            this.config.connectionType = e.target.value;
            this.updateVisualization();
        });
        
        document.getElementById('lineWidthSlider').addEventListener('input', (e) => {
            this.config.lineWidth = parseFloat(e.target.value);
            document.getElementById('lineWidthValue').textContent = this.config.lineWidth.toFixed(1);
            this.updateVisualization();
        });
        
        document.getElementById('lineColorPicker').addEventListener('input', (e) => {
            this.config.lineColor = e.target.value;
            document.getElementById('lineColorValue').textContent = this.config.lineColor;
            this.updateVisualization();
        });
        
        document.getElementById('lineColorMappingSelect').addEventListener('change', (e) => {
            this.config.lineColorMapping = e.target.value === 'none' ? null : e.target.value;
            this.updateVisualization();
        });
        
        document.getElementById('lineThicknessSelect').addEventListener('change', (e) => {
            this.config.lineThicknessMapping = e.target.value === 'none' ? null : e.target.value;
            this.updateVisualization();
        });
        
        document.getElementById('animateConnections').addEventListener('change', (e) => {
            this.config.animateConnections = e.target.checked;
        });
        
        // Filters are now handled in createFilterUI() with individual event listeners
        
        document.getElementById('topNInput').addEventListener('input', (e) => {
            this.config.topN = parseInt(e.target.value) || 10;
            this.updateVisualization();
        });
        
        document.getElementById('topNColumnSelect').addEventListener('change', (e) => {
            this.config.topNColumn = e.target.value === 'none' ? null : e.target.value;
            this.updateVisualization();
        });
        
        // Labels
        document.getElementById('showTooltips').addEventListener('change', (e) => {
            this.config.showTooltips = e.target.checked;
        });
        
        document.getElementById('showLabels').addEventListener('change', (e) => {
            this.config.showLabels = e.target.checked;
            this.updateVisualization();
        });
        
        // Export buttons
        document.getElementById('resetViewBtn').addEventListener('click', () => {
            this.resetView();
        });
        
        document.getElementById('exportImageBtn').addEventListener('click', () => {
            this.exportImage();
        });
        
        document.getElementById('exportVideoBtn').addEventListener('click', () => {
            this.exportVideo();
        });
        
        document.getElementById('exportModelBtn').addEventListener('click', () => {
            this.exportModel();
        });
        
        // Mobile menu
        document.getElementById('mobileMenuBtn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('open');
        });
        
        document.getElementById('closeSidebarBtn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('open');
        });
        
        // Mouse interaction
        this.renderer.domElement.addEventListener('mousemove', (e) => {
            this.onMouseMove(e);
        });
        
        this.renderer.domElement.addEventListener('click', (e) => {
            this.onMouseClick(e);
        });
        
        // Touch interaction for mobile
        this.renderer.domElement.addEventListener('touchmove', (e) => {
            if (e.touches.length === 1) {
                const touch = e.touches[0];
                const mouseEvent = new MouseEvent('mousemove', {
                    clientX: touch.clientX,
                    clientY: touch.clientY
                });
                this.onMouseMove(mouseEvent);
            }
        }, { passive: true });
        
        this.renderer.domElement.addEventListener('touchend', () => {
            this.hideTooltip();
        });
    }
    
    async handleFileUpload(file) {
        if (!file) return;
        
        const loadingIndicator = document.getElementById('loadingIndicator');
        loadingIndicator.style.display = 'block';
        
        try {
            const text = await file.text();
            let data;
            
            if (file.name.endsWith('.csv')) {
                data = this.parseCSV(text);
            } else if (file.name.endsWith('.json')) {
                data = JSON.parse(text);
                if (!Array.isArray(data)) {
                    throw new Error('JSON must be an array of objects');
                }
            } else {
                throw new Error('Unsupported file format');
            }
            
            this.loadData(data);
            this.showFilePreview(data);
        } catch (error) {
            alert('Error loading file: ' + error.message);
        } finally {
            loadingIndicator.style.display = 'none';
        }
    }
    
    handlePasteCSV() {
        const csvPasteArea = document.getElementById('csvPasteArea');
        if (!csvPasteArea) {
            alert('CSV paste area not found');
            return;
        }
        
        const csvText = csvPasteArea.value.trim();
        
        if (!csvText) {
            alert('Please paste some CSV data first');
            return;
        }
        
        const loadingIndicator = document.getElementById('loadingIndicator');
        if (loadingIndicator) {
            loadingIndicator.style.display = 'block';
        }
        
        try {
            const data = this.parseCSV(csvText);
            
            if (data.length === 0) {
                throw new Error('No data found in pasted CSV');
            }
            
            this.loadData(data);
            this.showFilePreview(data);
            
            // Clear the textarea after successful load
            csvPasteArea.value = '';
        } catch (error) {
            alert('Error parsing CSV: ' + (error.message || error.toString()));
            console.error('CSV parsing error:', error);
        } finally {
            if (loadingIndicator) {
                loadingIndicator.style.display = 'none';
            }
        }
    }
    
    parseCSV(text) {
        const lines = text.split(/\r?\n/).filter(line => line.trim());
        if (lines.length === 0) return [];
        
        // Parse CSV with proper handling of quoted values
        const parseCSVLine = (line) => {
            const result = [];
            let current = '';
            let inQuotes = false;
            
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                const nextChar = line[i + 1];
                
                if (char === '"') {
                    if (inQuotes && nextChar === '"') {
                        // Escaped quote
                        current += '"';
                        i++; // Skip next quote
                    } else {
                        // Toggle quote state
                        inQuotes = !inQuotes;
                    }
                } else if (char === ',' && !inQuotes) {
                    // End of field
                    result.push(current.trim());
                    current = '';
                } else {
                    current += char;
                }
            }
            result.push(current.trim()); // Last field
            return result;
        };
        
        const headers = parseCSVLine(lines[0]);
        const data = [];
        
        for (let i = 1; i < lines.length; i++) {
            const values = parseCSVLine(lines[i]);
            const obj = {};
            headers.forEach((header, index) => {
                let value = values[index] || '';
                // Remove surrounding quotes if present
                if (value.startsWith('"') && value.endsWith('"')) {
                    value = value.slice(1, -1);
                }
                // Try to parse as number
                const numValue = parseFloat(value);
                obj[header] = isNaN(numValue) || value === '' ? value : numValue;
            });
            data.push(obj);
        }
        
        return data;
    }
    
    loadData(data) {
        this.data = data;
        
        if (data.length === 0) {
            alert('No data loaded');
            return;
        }
        
        // Reset all filters when loading new data to prevent filtering out all rows
        this.config.numericFilters = {};
        this.config.categoricalFilters = {};
        this.config.dateFilters = {};
        
        // Extract columns
        this.columns = Object.keys(data[0]);
        this.numericColumns = this.columns.filter(col => {
            return data.some(row => typeof row[col] === 'number');
        });
        
        // Detect date columns
        this.dateColumns = this.columns.filter(col => {
            if (this.numericColumns.includes(col)) return false;
            return data.some(row => {
                const val = row[col];
                if (typeof val === 'string') {
                    const date = new Date(val);
                    return !isNaN(date.getTime());
                }
                return false;
            });
        });
        
        this.categoricalColumns = this.columns.filter(col => {
            return !this.numericColumns.includes(col) && !this.dateColumns.includes(col);
        });
        
        // Auto-select first three numeric columns as axes FIRST, before populating dropdowns
        const axisCandidates = this.numericColumns.filter(col => 
            col.toLowerCase() !== 'id' && col.toLowerCase() !== 'name'
        );
        
        if (axisCandidates.length >= 3) {
            this.config.xAxis = axisCandidates[0];
            this.config.yAxis = axisCandidates[1];
            this.config.zAxis = axisCandidates[2];
        } else if (this.numericColumns.length >= 3) {
            // Fallback: use first three numeric columns if not enough non-id columns
            // But skip 'id' if it's the first one
            const filtered = this.numericColumns.filter(col => col.toLowerCase() !== 'id');
            if (filtered.length >= 3) {
                this.config.xAxis = filtered[0];
                this.config.yAxis = filtered[1];
                this.config.zAxis = filtered[2];
            } else {
                this.config.xAxis = this.numericColumns[0];
                this.config.yAxis = this.numericColumns[1];
                this.config.zAxis = this.numericColumns[2];
            }
        }
        
        // Populate dropdowns (this will use the config values we just set)
        this.populateDropdowns();
        
        // Create filter UI
        this.createFilterUI();
        
        // Force set dropdown values after population (already done in populateDropdowns for axis selects)
        // But ensure they're set one more time to be sure
        if (this.config.xAxis) {
            const xSelect = document.getElementById('xAxisSelect');
            if (xSelect && xSelect.options.length > 0) {
                xSelect.value = this.config.xAxis;
            }
        }
        if (this.config.yAxis) {
            const ySelect = document.getElementById('yAxisSelect');
            if (ySelect && ySelect.options.length > 0) {
                ySelect.value = this.config.yAxis;
            }
        }
        if (this.config.zAxis) {
            const zSelect = document.getElementById('zAxisSelect');
            if (zSelect && zSelect.options.length > 0) {
                zSelect.value = this.config.zAxis;
            }
        }
        
        // Debug: log axes to console
        console.log('Axes set:', {
            x: this.config.xAxis,
            y: this.config.yAxis,
            z: this.config.zAxis,
            numericColumns: this.numericColumns
        });
        
        // Update axis labels
        this.updateAxisLabels();
        
        // Update visualization immediately
        this.updateVisualization();
    }
    
    populateDropdowns() {
        const populateSelect = (id, includeNone = true, filterNumeric = false) => {
            const select = document.getElementById(id);
            if (!select) {
                console.warn(`Select element with id "${id}" not found`);
                return;
            }
            
            const currentValue = select.value;
            select.innerHTML = '';
            
            if (includeNone) {
                const option = document.createElement('option');
                option.value = 'none';
                option.textContent = 'None';
                select.appendChild(option);
            }
            
            const columns = filterNumeric ? this.numericColumns : this.columns;
            columns.forEach(col => {
                const option = document.createElement('option');
                option.value = col;
                option.textContent = col;
                select.appendChild(option);
            });
            
            if (currentValue && columns.includes(currentValue)) {
                select.value = currentValue;
            }
        };
        
        // Populate axis selects with config values
        const xSelect = document.getElementById('xAxisSelect');
        if (xSelect) {
            xSelect.innerHTML = '';
            this.numericColumns.forEach(col => {
                const option = document.createElement('option');
                option.value = col;
                option.textContent = col;
                xSelect.appendChild(option);
            });
            if (this.config.xAxis && this.numericColumns.includes(this.config.xAxis)) {
                xSelect.value = this.config.xAxis;
            }
        }
        
        const ySelect = document.getElementById('yAxisSelect');
        if (ySelect) {
            ySelect.innerHTML = '';
            this.numericColumns.forEach(col => {
                const option = document.createElement('option');
                option.value = col;
                option.textContent = col;
                ySelect.appendChild(option);
            });
            if (this.config.yAxis && this.numericColumns.includes(this.config.yAxis)) {
                ySelect.value = this.config.yAxis;
            }
        }
        
        const zSelect = document.getElementById('zAxisSelect');
        if (zSelect) {
            zSelect.innerHTML = '';
            this.numericColumns.forEach(col => {
                const option = document.createElement('option');
                option.value = col;
                option.textContent = col;
                zSelect.appendChild(option);
            });
            if (this.config.zAxis && this.numericColumns.includes(this.config.zAxis)) {
                zSelect.value = this.config.zAxis;
            }
        }
        populateSelect('colorMappingSelect', true, false);
        populateSelect('sizeMappingSelect', true, true);
        populateSelect('glowMappingSelect', true, true);
        // filterColumnSelect removed - filters now use individual UI per column
        populateSelect('topNColumnSelect', true, true);
        populateSelect('lineColorMappingSelect', true, false);
        populateSelect('lineThicknessSelect', true, true);
        
        // Tooltip columns
        const tooltipColumnsDiv = document.getElementById('tooltipColumns');
        tooltipColumnsDiv.innerHTML = '';
        this.columns.forEach(col => {
            const label = document.createElement('label');
            label.className = 'checkbox-label';
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = col;
            checkbox.checked = true;
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(col));
            tooltipColumnsDiv.appendChild(label);
        });
    }
    
    loadDemoData() {
        // Generate demo dataset with intentional correlations for pattern hints
        const demoData = [];
        const categories = ['A', 'B', 'C', 'D', 'E'];
        
        for (let i = 0; i < 100; i++) {
            // Create intentional correlations:
            // - value and score are positively correlated (r ~ 0.8)
            // - weight and temperature are positively correlated (r ~ 0.7)
            // - pressure and velocity are negatively correlated (r ~ -0.6)
            
            const baseValue = Math.random() * 100;
            const noise1 = (Math.random() - 0.5) * 20;
            const noise2 = (Math.random() - 0.5) * 15;
            const noise3 = (Math.random() - 0.5) * 30;
            
            const value = baseValue;
            const score = baseValue * 8 + 200 + noise1; // Strong positive correlation with value
            const weight = baseValue * 0.4 + 10 + noise2; // Moderate positive correlation with value
            const temperature = weight * 0.6 + 20 + noise2; // Moderate positive correlation with weight
            const pressure = 300 - baseValue * 1.5 + noise3; // Negative correlation with value
            const velocity = pressure * 0.3 + 20 + noise3; // Moderate positive correlation with pressure
            
            demoData.push({
                id: i,
                name: `Node ${i}`,
                category: categories[Math.floor(Math.random() * categories.length)],
                value: Math.max(0, value),
                score: Math.max(0, score),
                weight: Math.max(0, weight),
                temperature: Math.max(0, temperature),
                pressure: Math.max(0, pressure),
                velocity: Math.max(0, velocity)
            });
        }
        
        this.loadData(demoData);
        document.getElementById('filePreview').innerHTML = '<p style="color: var(--text-muted); padding: 10px;">Demo dataset loaded (100 nodes)</p>';
    }
    
    showFilePreview(data) {
        const preview = document.getElementById('filePreview');
        if (data.length === 0) {
            preview.innerHTML = '';
            return;
        }
        
        const maxRows = 10;
        const rows = data.slice(0, maxRows);
        const columns = Object.keys(data[0]);
        
        let html = '<table><thead><tr>';
        columns.forEach(col => {
            html += `<th>${col}</th>`;
        });
        html += '</tr></thead><tbody>';
        
        rows.forEach(row => {
            html += '<tr>';
            columns.forEach(col => {
                html += `<td>${row[col]}</td>`;
            });
            html += '</tr>';
        });
        html += '</tbody></table>';
        
        if (data.length > maxRows) {
            html += `<p style="color: var(--text-muted); padding: 10px; text-align: center;">... and ${data.length - maxRows} more rows</p>`;
        }
        
        preview.innerHTML = html;
    }
    
    createFilterUI() {
        const numericContainer = document.getElementById('numericFilters');
        const categoricalContainer = document.getElementById('categoricalFilters');
        const dateContainer = document.getElementById('dateFilters');
        
        numericContainer.innerHTML = '';
        categoricalContainer.innerHTML = '';
        dateContainer.innerHTML = '';
        
        // Numeric filters with range sliders
        this.numericColumns.forEach(col => {
            const values = this.data.map(row => row[col]).filter(v => typeof v === 'number');
            if (values.length === 0) return;
            
            const min = Math.min(...values);
            const max = Math.max(...values);
            
            const filterDiv = document.createElement('div');
            filterDiv.className = 'filter-item';
            filterDiv.innerHTML = `
                <label>${col}</label>
                <div class="slider-container">
                    <span class="slider-label">${min.toFixed(2)}</span>
                    <input type="range" class="filter-slider" 
                           data-column="${col}" data-type="numeric" 
                           min="${min}" max="${max}" step="${(max - min) / 100}" 
                           value="${min}" id="filter-${col}-min">
                    <input type="range" class="filter-slider" 
                           data-column="${col}" data-type="numeric" 
                           min="${min}" max="${max}" step="${(max - min) / 100}" 
                           value="${max}" id="filter-${col}-max">
                    <span class="slider-label">${max.toFixed(2)}</span>
                </div>
            `;
            numericContainer.appendChild(filterDiv);
            
            // Initialize filter values
            if (!this.config.numericFilters[col]) {
                this.config.numericFilters[col] = { min, max };
            }
            
            // Event listeners
            ['min', 'max'].forEach(type => {
                const slider = document.getElementById(`filter-${col}-${type}`);
                if (slider) {
                slider.addEventListener('input', (e) => {
                    if (!e.target) return;
                    const value = parseFloat(e.target.value);
                    this.config.numericFilters[col][type] = value;
                    this.updateVisualization();
                });
                }
            });
        });
        
        // Categorical filters with checkboxes
        this.categoricalColumns.forEach(col => {
            const categories = [...new Set(this.data.map(row => row[col]))].sort();
            
            const filterDiv = document.createElement('div');
            filterDiv.className = 'filter-item';
            filterDiv.innerHTML = `
                <label>${col}</label>
                <div class="checkbox-group">
            `;
            
            categories.forEach(cat => {
                const label = document.createElement('label');
                label.className = 'checkbox-label';
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.value = cat;
                checkbox.checked = true;
                checkbox.dataset.column = col;
                checkbox.dataset.type = 'categorical';
                checkbox.addEventListener('change', () => {
                    if (!this.config.categoricalFilters[col]) {
                        this.config.categoricalFilters[col] = [];
                    }
                    if (checkbox.checked) {
                        if (!this.config.categoricalFilters[col].includes(cat)) {
                            this.config.categoricalFilters[col].push(cat);
                        }
                    } else {
                        this.config.categoricalFilters[col] = this.config.categoricalFilters[col].filter(c => c !== cat);
                    }
                    this.updateVisualization();
                });
                label.appendChild(checkbox);
                label.appendChild(document.createTextNode(cat));
                filterDiv.querySelector('.checkbox-group').appendChild(label);
            });
            
            filterDiv.innerHTML += '</div>';
            categoricalContainer.appendChild(filterDiv);
            
            // Initialize all categories as selected
            this.config.categoricalFilters[col] = [...categories];
        });
        
        // Date filters
        this.dateColumns.forEach(col => {
            const dates = this.data.map(row => {
                const val = row[col];
                if (typeof val === 'string') {
                    const date = new Date(val);
                    const time = date.getTime();
                    // Check if date is valid
                    if (!isNaN(time) && isFinite(time)) {
                        return time;
                    }
                }
                return null;
            }).filter(d => d !== null && isFinite(d));
            
            if (dates.length === 0) return;
            
            const min = Math.min(...dates);
            const max = Math.max(...dates);
            
            // Validate min and max are valid numbers
            if (!isFinite(min) || !isFinite(max) || isNaN(min) || isNaN(max)) {
                console.warn(`Invalid date range for column ${col}`);
                return;
            }
            
            // Format dates safely
            let minDateStr, maxDateStr;
            try {
                const minDate = new Date(min);
                const maxDate = new Date(max);
                if (isNaN(minDate.getTime()) || isNaN(maxDate.getTime())) {
                    console.warn(`Invalid date values for column ${col}`);
                    return;
                }
                minDateStr = minDate.toISOString().split('T')[0];
                maxDateStr = maxDate.toISOString().split('T')[0];
            } catch (e) {
                console.warn(`Error formatting dates for column ${col}:`, e);
                return;
            }
            
            const filterDiv = document.createElement('div');
            filterDiv.className = 'filter-item';
            filterDiv.innerHTML = `
                <label>${col}</label>
                <div class="slider-container">
                    <input type="date" class="date-input" 
                           data-column="${col}" data-type="date" 
                           id="filter-${col}-min" 
                           value="${minDateStr}">
                    <input type="date" class="date-input" 
                           data-column="${col}" data-type="date" 
                           id="filter-${col}-max" 
                           value="${maxDateStr}">
                </div>
            `;
            dateContainer.appendChild(filterDiv);
            
            // Initialize filter values
            if (!this.config.dateFilters[col]) {
                this.config.dateFilters[col] = { min, max };
            }
            
            // Event listeners
            ['min', 'max'].forEach(type => {
                const input = document.getElementById(`filter-${col}-${type}`);
                if (input) {
                    input.addEventListener('change', (e) => {
                        if (!e.target || !e.target.value) return;
                        const value = new Date(e.target.value).getTime();
                        if (!isNaN(value)) {
                            this.config.dateFilters[col][type] = value;
                            this.updateVisualization();
                        }
                    });
                }
            });
        });
    }
    
    calculateCorrelations(filteredData) {
        if (filteredData.length < 3) return []; // Need at least 3 points for correlation
        
        const correlations = [];
        const numericCols = this.numericColumns.filter(col => 
            filteredData.some(row => typeof row[col] === 'number')
        );
        
        for (let i = 0; i < numericCols.length; i++) {
            for (let j = i + 1; j < numericCols.length; j++) {
                const col1 = numericCols[i];
                const col2 = numericCols[j];
                
                const values1 = filteredData.map(row => row[col1]).filter(v => typeof v === 'number');
                const values2 = filteredData.map(row => row[col2]).filter(v => typeof v === 'number');
                
                if (values1.length !== values2.length || values1.length < 3) continue;
                
                const correlation = this.pearsonCorrelation(values1, values2);
                const absCorr = Math.abs(correlation);
                
                if (absCorr >= 0.4) { // Moderate or strong correlation
                    correlations.push({
                        col1,
                        col2,
                        correlation,
                        strength: absCorr >= 0.7 ? 'strong' : 'moderate'
                    });
                }
            }
        }
        
        return correlations.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));
    }
    
    pearsonCorrelation(x, y) {
        const n = x.length;
        if (n === 0) return 0;
        
        const sumX = x.reduce((a, b) => a + b, 0);
        const sumY = y.reduce((a, b) => a + b, 0);
        const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
        const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
        const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);
        
        const numerator = n * sumXY - sumX * sumY;
        const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
        
        return denominator === 0 ? 0 : numerator / denominator;
    }
    
    updateVisualization() {
        if (!this.data || !this.config.xAxis || !this.config.yAxis || !this.config.zAxis) {
            return;
        }
        
        // Update axis labels
        this.updateAxisLabels();
        
        // Clear existing visualization
        this.clearVisualization();
        
        // Filter data
        let filteredData = this.filterData(this.data);
        
        // Debug: log filtered data count
        console.log('Filtered data count:', filteredData.length, 'out of', this.data.length);
        
        if (filteredData.length === 0) {
            console.warn('No data after filtering! Check filter settings.');
            return;
        }
        
        // Calculate and display correlations if enabled
        if (this.config.showPatternHints) {
            const correlations = this.calculateCorrelations(filteredData);
            console.log('Pattern hints enabled, correlations found:', correlations.length);
            this.displayPatternHints(correlations);
        } else {
            const overlay = document.getElementById('patternHintsOverlay');
            if (overlay) {
                overlay.style.display = 'none';
            }
        }
        
        // Normalize data
        const normalizedData = this.normalizeData(filteredData);
        
        // Debug: log normalized data
        console.log('Normalized data sample:', normalizedData.slice(0, 3));
        
        // Create nodes with fade animation
        this.createNodes(normalizedData);
        
        // Create connections
        if (this.config.showConnections) {
            this.createConnections(normalizedData);
        }
        
        // Update stats
        this.updateStats();
    }
    
    filterData(data) {
        let filtered = [...data];
        
        // Apply numeric filters (only if filters are initialized)
        if (this.config.numericFilters && Object.keys(this.config.numericFilters).length > 0) {
            Object.keys(this.config.numericFilters).forEach(col => {
                const filter = this.config.numericFilters[col];
                if (filter && typeof filter.min === 'number' && typeof filter.max === 'number') {
                    filtered = filtered.filter(row => {
                        const value = row[col];
                        if (typeof value !== 'number') return false;
                        return value >= filter.min && value <= filter.max;
                    });
                }
            });
        }
        
        // Apply categorical filters
        Object.keys(this.config.categoricalFilters).forEach(col => {
            const allowedValues = this.config.categoricalFilters[col];
            if (allowedValues.length > 0) {
                filtered = filtered.filter(row => allowedValues.includes(row[col]));
            }
        });
        
        // Apply date filters
        Object.keys(this.config.dateFilters).forEach(col => {
            const filter = this.config.dateFilters[col];
            filtered = filtered.filter(row => {
                const val = row[col];
                if (typeof val === 'string') {
                    const date = new Date(val).getTime();
                    return date >= filter.min && date <= filter.max;
                }
                return false;
            });
        });
        
        // Highlight top N
        if (this.config.topNColumn && this.numericColumns.includes(this.config.topNColumn)) {
            filtered.sort((a, b) => b[this.config.topNColumn] - a[this.config.topNColumn]);
            // Mark top N for highlighting
            filtered.forEach((row, index) => {
                row._isTopN = index < this.config.topN;
            });
        }
        
        return filtered;
    }
    
    displayPatternHints(correlations) {
        const overlay = document.getElementById('patternHintsOverlay');
        const list = document.getElementById('patternHintsList');
        
        if (!overlay) {
            console.warn('Pattern hints overlay not found');
            return;
        }
        if (!list) {
            console.warn('Pattern hints list not found');
            return;
        }
        
        if (correlations.length === 0) {
            console.log('No correlations found to display');
            overlay.style.display = 'none';
            return;
        }
        
        console.log('Displaying', correlations.length, 'correlations');
        overlay.style.display = 'block';
        list.innerHTML = '';
        
        correlations.slice(0, 5).forEach(corr => { // Show top 5
            const item = document.createElement('div');
            item.className = 'pattern-hint-item';
            const direction = corr.correlation > 0 ? '↑' : '↓';
            const strengthClass = corr.strength === 'strong' ? 'strong' : 'moderate';
            item.innerHTML = `
                <span class="pattern-hint-text ${strengthClass}">
                    ${corr.col1} ${direction} as ${corr.col2} ${direction} 
                    <span class="correlation-value">(r = ${corr.correlation.toFixed(2)})</span>
                </span>
            `;
            list.appendChild(item);
        });
    }
    
    normalizeData(data) {
        const normalized = data.map(row => ({ ...row }));
        
        ['x', 'y', 'z'].forEach(axis => {
            const col = this.config[`${axis}Axis`];
            if (!col) return;
            
            const values = normalized.map(row => row[col]).filter(v => typeof v === 'number');
            if (values.length === 0) return;
            
            const min = Math.min(...values);
            const max = Math.max(...values);
            const range = max - min || 1;
            
            normalized.forEach(row => {
                let value = row[col];
                if (typeof value !== 'number') {
                    value = 0;
                }
                
                if (this.config[`${axis}LogScale`] && value > 0) {
                    value = Math.log10(value + 1);
                    const logMin = Math.log10(min + 1);
                    const logMax = Math.log10(max + 1);
                    const logRange = logMax - logMin || 1;
                    row[`_${axis}`] = ((value - logMin) / logRange) * 40 - 20;
                } else {
                    row[`_${axis}`] = ((value - min) / range) * 40 - 20;
                }
            });
        });
        
        return normalized;
    }
    
    createNodes(data) {
        this.nodes = data;
        this.nodeMeshes = [];
        
        if (data.length === 0) {
            console.warn('No data to create nodes from');
            return;
        }
        
        // Debug: log first node position
        if (data[0]) {
            console.log('First node position:', {
                x: data[0]._x,
                y: data[0]._y,
                z: data[0]._z,
                row: data[0]
            });
        }
        
        // Calculate color, size, and glow ranges
        const colorRange = this.calculateRange(data, this.config.colorMapping);
        const sizeRange = this.calculateRange(data, this.config.sizeMapping);
        const glowRange = this.calculateRange(data, this.config.glowMapping);
        
        data.forEach((row, index) => {
            // Check if position values are valid
            if (row._x === undefined || row._y === undefined || row._z === undefined) {
                console.warn('Node missing position data:', row);
                return;
            }
            
            const position = new THREE.Vector3(row._x, row._y, row._z);
            
            // Size
            let size = 1;
            if (this.config.sizeMapping && sizeRange) {
                const value = row[this.config.sizeMapping];
                if (typeof value === 'number') {
                    const normalized = (value - sizeRange.min) / (sizeRange.max - sizeRange.min || 1);
                    size = 0.5 + normalized * 2; // 0.5 to 2.5
                }
            }
            
            // Color
            let color = new THREE.Color(0x9b59b6);
            if (this.config.colorMapping && colorRange) {
                if (this.numericColumns.includes(this.config.colorMapping)) {
                    const value = row[this.config.colorMapping];
                    if (typeof value === 'number') {
                        const normalized = (value - colorRange.min) / (colorRange.max - colorRange.min || 1);
                        color = new THREE.Color().setHSL(0.75 - normalized * 0.5, 1, 0.5);
                    }
                } else {
                    // Categorical color mapping
                    const categories = [...new Set(data.map(r => r[this.config.colorMapping]))];
                    const categoryIndex = categories.indexOf(row[this.config.colorMapping]);
                    const hue = (categoryIndex / categories.length) * 0.8;
                    color = new THREE.Color().setHSL(hue, 1, 0.5);
                }
            }
            
            // Glow/Opacity
            let opacity = 1;
            if (this.config.glowMapping && glowRange) {
                const value = row[this.config.glowMapping];
                if (typeof value === 'number') {
                    const normalized = (value - glowRange.min) / (glowRange.max - glowRange.min || 1);
                    opacity = 0.5 + normalized * 0.5; // 0.5 to 1
                }
            }
            
            // Highlight top N
            if (row._isTopN) {
                color = new THREE.Color(0xffff00);
                size *= 1.5;
            }
            
            // Create geometry based on shape
            let geometry;
            switch (this.config.nodeShape) {
                case 'cube':
                    geometry = new THREE.BoxGeometry(size, size, size);
                    break;
                case 'pyramid':
                    geometry = new THREE.ConeGeometry(size, size * 1.5, 4);
                    break;
                case 'star':
                    geometry = new THREE.OctahedronGeometry(size);
                    break;
                default: // sphere
                    geometry = new THREE.SphereGeometry(size, 16, 16);
            }
            
            // Material
            const material = new THREE.MeshStandardMaterial({
                color: color,
                emissive: color,
                emissiveIntensity: 0.5,
                transparent: true,
                opacity: opacity
            });
            
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.copy(position);
            mesh.userData = { row, index, targetOpacity: opacity, currentOpacity: opacity };
            
            // Set initial opacity (fade in can be added later if needed)
            material.opacity = opacity;
            
            // Add glow effect
            if (row._isTopN || this.config.glowMapping) {
                const glowGeometry = geometry.clone();
                glowGeometry.scale(1.2, 1.2, 1.2);
                const glowMaterial = new THREE.MeshBasicMaterial({
                    color: color,
                    transparent: true,
                    opacity: 0.3
                });
                const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
                mesh.add(glowMesh);
            }
            
            this.scene.add(mesh);
            this.nodeMeshes.push(mesh);
            
            // Add label if enabled
            if (this.config.showLabels && row.name) {
                this.createLabel(mesh, row.name);
            }
        });
    }
    
    createLabel(mesh, text) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        
        context.fillStyle = 'rgba(0, 0, 0, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#9b59b6';
        context.font = '24px Orbitron';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, canvas.width / 2, canvas.height / 2);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(4, 1, 1);
        sprite.position.set(0, 2, 0);
        mesh.add(sprite);
    }
    
    createConnections(data) {
        this.connections = [];
        this.connectionLines = [];
        
        if (data.length < 2) return;
        
        const connections = [];
        
        if (this.config.connectionType === 'similarity') {
            // Connect nodes based on distance
            for (let i = 0; i < data.length; i++) {
                for (let j = i + 1; j < data.length; j++) {
                    const pos1 = new THREE.Vector3(data[i]._x, data[i]._y, data[i]._z);
                    const pos2 = new THREE.Vector3(data[j]._x, data[j]._y, data[j]._z);
                    const distance = pos1.distanceTo(pos2);
                    
                    if (distance < 15) { // Threshold for connections
                        connections.push({ from: i, to: j, distance });
                    }
                }
            }
        } else if (this.config.connectionType === 'category') {
            // Connect nodes with same category
            const categoryCol = this.categoricalColumns[0];
            if (categoryCol) {
                const groups = {};
                data.forEach((row, index) => {
                    const cat = row[categoryCol];
                    if (!groups[cat]) groups[cat] = [];
                    groups[cat].push(index);
                });
                
                Object.values(groups).forEach(group => {
                    for (let i = 0; i < group.length; i++) {
                        for (let j = i + 1; j < group.length; j++) {
                            connections.push({ from: group[i], to: group[j] });
                        }
                    }
                });
            }
        }
        
        // Limit connections for performance
        connections.sort((a, b) => (a.distance || 0) - (b.distance || 0));
        const maxConnections = Math.min(connections.length, 200);
        
        const thicknessRange = this.calculateRange(data, this.config.lineThicknessMapping);
        const colorRange = this.calculateRange(data, this.config.lineColorMapping);
        
        // Parse base color
        const baseColorHex = this.config.lineColor.replace('#', '');
        const baseColor = new THREE.Color(parseInt(baseColorHex, 16));
        
        connections.slice(0, maxConnections).forEach(conn => {
            const fromNode = this.nodeMeshes[conn.from];
            const toNode = this.nodeMeshes[conn.to];
            
            if (!fromNode || !toNode) return;
            
            const geometry = new THREE.BufferGeometry().setFromPoints([
                fromNode.position,
                toNode.position
            ]);
            
            // Calculate line width (base width + optional mapping)
            let lineWidth = this.config.lineWidth;
            if (this.config.lineThicknessMapping && thicknessRange) {
                const value = data[conn.from][this.config.lineThicknessMapping];
                if (typeof value === 'number') {
                    const normalized = (value - thicknessRange.min) / (thicknessRange.max - thicknessRange.min || 1);
                    // Apply mapping as multiplier to base width
                    lineWidth = this.config.lineWidth * (0.3 + normalized * 1.4); // 0.3x to 1.7x multiplier
                }
            }
            
            // Calculate line color (base color or mapped)
            let lineColor = baseColor.clone();
            if (this.config.lineColorMapping && colorRange) {
                if (this.numericColumns.includes(this.config.lineColorMapping)) {
                    const value = data[conn.from][this.config.lineColorMapping];
                    if (typeof value === 'number') {
                        const normalized = (value - colorRange.min) / (colorRange.max - colorRange.min || 1);
                        // Create gradient from purple to cyan
                        lineColor = new THREE.Color().setHSL(0.75 - normalized * 0.5, 1, 0.5);
                    }
                } else {
                    // Categorical color mapping
                    const categories = [...new Set(data.map(r => r[this.config.lineColorMapping]))];
                    const categoryIndex = categories.indexOf(data[conn.from][this.config.lineColorMapping]);
                    const hue = (categoryIndex / categories.length) * 0.8;
                    lineColor = new THREE.Color().setHSL(hue, 1, 0.5);
                }
            }
            
            const material = new THREE.LineBasicMaterial({
                color: lineColor,
                transparent: true,
                opacity: 0.3,
                linewidth: lineWidth
            });
            
            const line = new THREE.Line(geometry, material);
            line.userData = { from: conn.from, to: conn.to };
            this.scene.add(line);
            this.connectionLines.push(line);
            this.connections.push(conn);
        });
    }
    
    calculateRange(data, column) {
        if (!column || !this.numericColumns.includes(column)) return null;
        
        const values = data.map(row => row[column]).filter(v => typeof v === 'number');
        if (values.length === 0) return null;
        
        return {
            min: Math.min(...values),
            max: Math.max(...values)
        };
    }
    
    clearVisualization() {
        // Remove nodes
        this.nodeMeshes.forEach(mesh => {
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        });
        this.nodeMeshes = [];
        
        // Remove connections
        this.connectionLines.forEach(line => {
            this.scene.remove(line);
            line.geometry.dispose();
            line.material.dispose();
        });
        this.connectionLines = [];
        this.connections = [];
    }
    
    updateStats() {
        document.getElementById('nodeCount').textContent = this.data ? this.data.length : 0;
        document.getElementById('connectionCount').textContent = this.connections.length;
        document.getElementById('visibleCount').textContent = this.nodeMeshes.length;
    }
    
    onMouseMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObjects(this.nodeMeshes);
        
        if (intersects.length > 0 && this.config.showTooltips) {
            const mesh = intersects[0].object;
            this.hoveredNode = mesh;
            this.showTooltip(mesh.userData.row, event.clientX, event.clientY);
        } else {
            this.hideTooltip();
        }
    }
    
    onMouseClick(event) {
        // Could add click interactions here
    }
    
    showTooltip(row, x, y) {
        if (!this.config.showTooltips) return;
        
        const tooltipColumns = Array.from(document.querySelectorAll('#tooltipColumns input:checked'))
            .map(cb => cb.value);
        
        let html = `<h4>${row.name || 'Node'}</h4>`;
        tooltipColumns.forEach(col => {
            if (row[col] !== undefined) {
                html += `<p><strong>${col}:</strong> ${row[col]}</p>`;
            }
        });
        
        this.tooltipElement.innerHTML = html;
        this.tooltipElement.style.display = 'block';
        this.tooltipElement.style.left = (x + 10) + 'px';
        this.tooltipElement.style.top = (y + 10) + 'px';
    }
    
    hideTooltip() {
        this.tooltipElement.style.display = 'none';
    }
    
    resetView() {
        this.camera.position.set(0, 0, 50);
        this.controls.reset();
    }
    
    createLogoCanvas() {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 120;
        const ctx = canvas.getContext('2d');
        
        // Black background with transparency
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw network of nodes (background pattern)
        const nodes = [
            { x: 50, y: 30 }, { x: 120, y: 20 }, { x: 200, y: 25 },
            { x: 280, y: 35 }, { x: 350, y: 30 }, { x: 100, y: 80 },
            { x: 220, y: 85 }, { x: 320, y: 90 }
        ];
        
        // Draw connections
        ctx.strokeStyle = '#9b59b6';
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.4;
        nodes.forEach((node, i) => {
            nodes.slice(i + 1).forEach(other => {
                const dist = Math.sqrt(Math.pow(node.x - other.x, 2) + Math.pow(node.y - other.y, 2));
                if (dist < 100) {
                    ctx.beginPath();
                    ctx.moveTo(node.x, node.y);
                    ctx.lineTo(other.x, other.y);
                    ctx.stroke();
                }
            });
        });
        
        // Draw nodes
        ctx.globalAlpha = 0.8;
        nodes.forEach(node => {
            ctx.beginPath();
            ctx.arc(node.x, node.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#9b59b6';
            ctx.fill();
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#9b59b6';
            ctx.fill();
        });
        
        // Draw "SCULPTRIX" text
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
        // Use system fonts with Orbitron as preferred, fallback to sans-serif
        ctx.font = 'bold 48px "Orbitron", "Arial Black", "Arial", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Text with glow effect (multiple layers)
        const text = 'SCULPTRIX';
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        
        // Outer glow
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#9b59b6';
        ctx.fillStyle = '#9b59b6';
        ctx.fillText(text, x, y);
        
        // Main text
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#8e44ad';
        ctx.fillStyle = '#9b59b6';
        ctx.fillText(text, x, y);
        
        // Inner highlight
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#bb8fce';
        ctx.fillText(text, x, y - 1);
        
        return canvas;
    }
    
    exportImage() {
        this.renderer.render(this.scene, this.camera);
        
        // Get canvas data
        const canvas = this.renderer.domElement;
        const width = canvas.width;
        const height = canvas.height;
        
        // Create composite canvas
        const compositeCanvas = document.createElement('canvas');
        compositeCanvas.width = width;
        compositeCanvas.height = height;
        const ctx = compositeCanvas.getContext('2d');
        
        // Draw main canvas
        ctx.drawImage(canvas, 0, 0);
        
        // Add logo in bottom-right corner
        const logoCanvas = this.logoCanvas || this.createLogoCanvas();
        const logoSize = Math.min(width * 0.15, 200);
        const logoX = width - logoSize - 20;
        const logoY = height - logoSize * 0.3 - 20;
        ctx.drawImage(logoCanvas, logoX, logoY, logoSize, logoSize * 0.3);
        
        // Export
        const dataURL = compositeCanvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = 'sculptrix-export.png';
        link.href = dataURL;
        link.click();
    }
    
    async exportVideo() {
        // Create composite canvas for video with logo
        const canvas = this.renderer.domElement;
        const compositeCanvas = document.createElement('canvas');
        compositeCanvas.width = canvas.width;
        compositeCanvas.height = canvas.height;
        const compositeCtx = compositeCanvas.getContext('2d');
        
        const stream = compositeCanvas.captureStream(30);
        const recorder = new MediaRecorder(stream);
        const chunks = [];
        
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = 'sculptrix-export.webm';
            link.href = url;
            link.click();
        };
        
        // Orbit camera for 5 seconds
        recorder.start();
        const startTime = Date.now();
        const duration = 5000;
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            if (elapsed < duration) {
                this.camera.position.x = Math.cos(elapsed / 1000) * 50;
                this.camera.position.z = Math.sin(elapsed / 1000) * 50;
                this.camera.lookAt(0, 0, 0);
                this.controls.update();
                this.renderer.render(this.scene, this.camera);
                
                // Composite with logo - clear and redraw each frame
                compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
                compositeCtx.drawImage(canvas, 0, 0);
                const logoCanvas = this.logoCanvas || this.createLogoCanvas();
                if (logoCanvas) {
                    const logoSize = Math.min(compositeCanvas.width * 0.15, 200);
                    const logoX = compositeCanvas.width - logoSize - 20;
                    const logoY = compositeCanvas.height - logoSize * 0.3 - 20;
                    compositeCtx.drawImage(logoCanvas, logoX, logoY, logoSize, logoSize * 0.3);
                }
                
                requestAnimationFrame(animate);
            } else {
                recorder.stop();
            }
        };
        animate();
    }
    
    exportModel() {
        // Export as GLTF using Three.js exporter
        if (typeof THREE.GLTFExporter === 'undefined') {
            alert('GLTF Exporter not loaded. Please include the GLTFExporter script.');
            return;
        }
        
        const exporter = new THREE.GLTFExporter();
        exporter.parse(this.scene, (result) => {
            const output = JSON.stringify(result, null, 2);
            const blob = new Blob([output], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = 'sculptrix-export.gltf';
            link.href = url;
            link.click();
        });
    }
    
    
    createAxes() {
        // Remove existing axes (only labels, no lines)
        this.axisLines.forEach(line => this.scene.remove(line));
        this.axisLabels.forEach(label => this.scene.remove(label));
        this.axisLines = [];
        this.axisLabels = [];
        
        // Don't create axis lines/arrows - only labels will be created in updateAxisLabels()
        this.updateAxisLabels();
    }
    
    createGizmo() {
        // Remove existing gizmo - no longer showing X, Y, Z labels
        if (this.gizmo) {
            this.scene.remove(this.gizmo);
            this.gizmo = null;
        }
        // Gizmo removed - only axis end labels (column names) remain
    }
    
    updateAxisLabels() {
        // Remove existing labels
        this.axisLabels.forEach(label => this.scene.remove(label));
        this.axisLabels = [];
        
        if (!this.config.xAxis && !this.config.yAxis && !this.config.zAxis) {
            return;
        }
        
        const axisLength = 25;
        const axisConfigs = [
            { axis: 'x', column: this.config.xAxis, pos: [axisLength, 0, 0], color: 0xff0000 },
            { axis: 'y', column: this.config.yAxis, pos: [0, axisLength, 0], color: 0x00ff00 },
            { axis: 'z', column: this.config.zAxis, pos: [0, 0, axisLength], color: 0x0000ff }
        ];
        
        axisConfigs.forEach(config => {
            if (!config.column) return;
            
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = 256;
            canvas.height = 64;
            
            // Background
            context.fillStyle = 'rgba(0, 0, 0, 0.8)';
            context.fillRect(0, 0, canvas.width, canvas.height);
            
            // Border
            context.strokeStyle = `#${config.color.toString(16).padStart(6, '0')}`;
            context.lineWidth = 2;
            context.strokeRect(0, 0, canvas.width, canvas.height);
            
            // Text
            context.fillStyle = `#${config.color.toString(16).padStart(6, '0')}`;
            context.font = 'bold 20px Orbitron';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(config.column.toUpperCase(), canvas.width / 2, canvas.height / 2);
            
            const texture = new THREE.CanvasTexture(canvas);
            const spriteMaterial = new THREE.SpriteMaterial({ 
                map: texture,
                transparent: true
            });
            const sprite = new THREE.Sprite(spriteMaterial);
            sprite.scale.set(8, 2, 1);
            sprite.position.set(config.pos[0] + 2, config.pos[1] + 2, config.pos[2] + 2);
            sprite.userData = { axis: config.axis, column: config.column };
            this.scene.add(sprite);
            this.axisLabels.push(sprite);
        });
    }
    
    // Enhanced pattern detection for cinematic video
    detectPatterns(filteredData) {
        const patterns = {
            correlations: [],
            topN: [],
            clusters: []
        };
        
        patterns.correlations = this.calculateCorrelations(filteredData);
        
        if (this.config.topNColumn && this.numericColumns.includes(this.config.topNColumn)) {
            const sorted = [...filteredData].sort((a, b) => 
                b[this.config.topNColumn] - a[this.config.topNColumn]
            );
            patterns.topN = sorted.slice(0, this.config.topN).map((row) => ({
                row,
                value: row[this.config.topNColumn]
            }));
        }
        
        if (filteredData.length > 10) {
            patterns.clusters = this.detectClusters(filteredData);
        }
        
        return patterns;
    }
    
    detectClusters(data) {
        const positions = data.map(row => ({
            x: row._x || 0, y: row._y || 0, z: row._z || 0, row
        }));
        
        const clusters = [];
        const visited = new Set();
        const threshold = 10;
        
        positions.forEach((pos, i) => {
            if (visited.has(i)) return;
            const cluster = [pos];
            visited.add(i);
            
            positions.forEach((other, j) => {
                if (i === j || visited.has(j)) return;
                const dist = Math.sqrt(
                    Math.pow(pos.x - other.x, 2) + Math.pow(pos.y - other.y, 2) + Math.pow(pos.z - other.z, 2)
                );
                if (dist < threshold) {
                    cluster.push(other);
                    visited.add(j);
                }
            });
            
            if (cluster.length >= 3) {
                const center = {
                    x: cluster.reduce((sum, p) => sum + p.x, 0) / cluster.length,
                    y: cluster.reduce((sum, p) => sum + p.y, 0) / cluster.length,
                    z: cluster.reduce((sum, p) => sum + p.z, 0) / cluster.length
                };
                clusters.push({ center, nodes: cluster, size: cluster.length });
            }
        });
        
        return clusters.sort((a, b) => b.size - a.size).slice(0, 3);
    }
    
    createCameraKeyframes(patterns, duration) {
        const keyframes = [];
        const segmentDuration = duration / 4;
        
        keyframes.push({
            time: 0,
            position: { x: 0, y: 0, z: 50 },
            target: { x: 0, y: 0, z: 0 },
            duration: segmentDuration * 0.5
        });
        
        let currentTime = segmentDuration * 0.5;
        
        if (patterns.topN.length > 0) {
            const topNode = patterns.topN[0];
            const mesh = this.nodeMeshes.find(m => m.userData.row === topNode.row);
            if (mesh) {
                const pos = mesh.position;
                keyframes.push({
                    time: currentTime,
                    position: { x: pos.x + 10, y: pos.y + 10, z: pos.z + 15 },
                    target: { x: pos.x, y: pos.y, z: pos.z },
                    duration: segmentDuration,
                    highlight: { type: 'topN', nodes: patterns.topN.slice(0, 5) }
                });
                currentTime += segmentDuration;
            }
        }
        
        if (patterns.clusters.length > 0) {
            const cluster = patterns.clusters[0];
            const center = cluster.center;
            keyframes.push({
                time: currentTime,
                position: { 
                    x: center.x + 20 * Math.cos(Math.PI/4), 
                    y: center.y + 10, 
                    z: center.z + 20 * Math.sin(Math.PI/4) 
                },
                target: { x: center.x, y: center.y, z: center.z },
                duration: segmentDuration * 1.5,
                highlight: { type: 'cluster', nodes: cluster.nodes.map(n => n.row) }
            });
            currentTime += segmentDuration * 1.5;
        }
        
        if (patterns.correlations.length > 0) {
            keyframes.push({
                time: currentTime,
                position: { x: 0, y: 20, z: 40 },
                target: { x: 0, y: 0, z: 0 },
                duration: segmentDuration,
                highlight: { type: 'correlation' },
                showPattern: patterns.correlations[0]
            });
            currentTime += segmentDuration;
        }
        
        keyframes.push({
            time: currentTime,
            position: { x: 30, y: 30, z: 50 },
            target: { x: 0, y: 0, z: 0 },
            duration: duration - currentTime
        });
        
        return keyframes;
    }
    
    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
    
    updateCinematicCamera(currentTime) {
        if (!this.cameraKeyframes || this.cameraKeyframes.length === 0) return;
        
        let activeKeyframe = null;
        let nextKeyframe = null;
        
        for (let i = 0; i < this.cameraKeyframes.length - 1; i++) {
            const kf = this.cameraKeyframes[i];
            const nextKf = this.cameraKeyframes[i + 1];
            if (currentTime >= kf.time && currentTime < kf.time + kf.duration) {
                activeKeyframe = kf;
                nextKeyframe = nextKf;
                break;
            }
        }
        
        if (!activeKeyframe) {
            const last = this.cameraKeyframes[this.cameraKeyframes.length - 1];
            this.camera.position.set(last.position.x, last.position.y, last.position.z);
            this.camera.lookAt(new THREE.Vector3(last.target.x, last.target.y, last.target.z));
            return;
        }
        
        const progress = (currentTime - activeKeyframe.time) / activeKeyframe.duration;
        const eased = this.easeInOutCubic(Math.min(1, progress));
        
        const startPos = activeKeyframe.position;
        const endPos = nextKeyframe ? nextKeyframe.position : activeKeyframe.position;
        const startTarget = activeKeyframe.target;
        const endTarget = nextKeyframe ? nextKeyframe.target : activeKeyframe.target;
        
        this.camera.position.set(
            startPos.x + (endPos.x - startPos.x) * eased,
            startPos.y + (endPos.y - startPos.y) * eased,
            startPos.z + (endPos.z - startPos.z) * eased
        );
        
        this.camera.lookAt(
            new THREE.Vector3(
                startTarget.x + (endTarget.x - startTarget.x) * eased,
                startTarget.y + (endTarget.y - startTarget.y) * eased,
                startTarget.z + (endTarget.z - startTarget.z) * eased
            )
        );
        
        if (activeKeyframe.highlight) {
            this.updateHighlights(activeKeyframe.highlight);
        }
        
        if (activeKeyframe.showPattern && progress < 0.3) {
            this.showPatternOverlay(activeKeyframe.showPattern);
        } else {
            this.hidePatternOverlay();
        }
    }
    
    updateHighlights(highlight) {
        this.highlightedNodes.clear();
        
        if (highlight.type === 'topN') {
            highlight.nodes.forEach(item => {
                const mesh = this.nodeMeshes.find(m => m.userData.row === item.row);
                if (mesh) this.highlightedNodes.add(mesh);
            });
        } else if (highlight.type === 'cluster') {
            highlight.nodes.forEach(row => {
                const mesh = this.nodeMeshes.find(m => m.userData.row === row);
                if (mesh) this.highlightedNodes.add(mesh);
            });
        }
        
        this.nodeMeshes.forEach(mesh => {
            const isHighlighted = this.highlightedNodes.has(mesh);
            if (isHighlighted) {
                mesh.material.emissiveIntensity = 1.0;
                mesh.material.emissive = new THREE.Color(0xffff00);
            } else {
                mesh.material.emissiveIntensity = 0.5;
                if (mesh.userData.row._isTopN) {
                    mesh.material.emissive = new THREE.Color(0xffff00);
                } else {
                    mesh.material.emissive = mesh.material.color;
                }
            }
        });
    }
    
    showPatternOverlay(correlation) {
        const overlay = document.getElementById('patternHintsOverlay');
        if (!overlay) return;
        
        const direction = correlation.correlation > 0 ? '↑' : '↓';
        const strengthClass = correlation.strength === 'strong' ? 'strong' : 'moderate';
        
        const list = document.getElementById('patternHintsList');
        if (list) {
            list.innerHTML = `
                <div class="pattern-hint-item">
                    <span class="pattern-hint-text ${strengthClass}">
                        ${correlation.col1} ${direction} as ${correlation.col2} ${direction} 
                        <span class="correlation-value">(r = ${correlation.correlation.toFixed(2)})</span>
                    </span>
                </div>
            `;
        }
        
        overlay.style.display = 'block';
    }
    
    hidePatternOverlay() {
        const overlay = document.getElementById('patternHintsOverlay');
        if (overlay) overlay.style.display = 'none';
    }
    
    async generateCinematicVideo() {
        if (!this.data || !this.config.xAxis || !this.config.yAxis || !this.config.zAxis) {
            alert('Please load data and set axes before generating video');
            return;
        }
        
        const duration = parseInt(document.getElementById('videoDuration').value) || 10;
        const resolution = document.getElementById('videoResolution').value;
        
        const progressDiv = document.getElementById('videoProgress');
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        progressDiv.style.display = 'block';
        progressFill.style.width = '0%';
        progressText.textContent = 'Analyzing patterns...';
        
        const filteredData = this.filterData(this.data);
        if (filteredData.length === 0) {
            alert('No data to visualize. Adjust filters.');
            progressDiv.style.display = 'none';
            return;
        }
        
        const normalizedData = this.normalizeData(filteredData);
        this.updateVisualization();
        await new Promise(resolve => setTimeout(resolve, 500));
        
        progressText.textContent = 'Detecting patterns...';
        progressFill.style.width = '20%';
        
        const patterns = this.detectPatterns(normalizedData);
        
        progressText.textContent = 'Planning camera movements...';
        progressFill.style.width = '40%';
        
        this.cameraKeyframes = this.createCameraKeyframes(patterns, duration);
        
        progressText.textContent = 'Starting video capture...';
        progressFill.style.width = '60%';
        
        const canvas = this.renderer.domElement;
        
        // Create composite canvas for video with logo
        const compositeCanvas = document.createElement('canvas');
        compositeCanvas.width = canvas.width;
        compositeCanvas.height = canvas.height;
        const compositeCtx = compositeCanvas.getContext('2d');
        
        // Capture stream from composite canvas (not the 3D canvas)
        const stream = compositeCanvas.captureStream(30);
        this.videoRecorder = new MediaRecorder(stream, {
            mimeType: 'video/webm;codecs=vp9'
        });
        
        this.videoChunks = [];
        this.videoRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) this.videoChunks.push(e.data);
        };
        
        this.videoRecorder.onstop = () => {
            const blob = new Blob(this.videoChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = `sculptrix-cinematic-${Date.now()}.webm`;
            link.href = url;
            link.click();
            
            progressText.textContent = 'Video generated!';
            progressFill.style.width = '100%';
            
            setTimeout(() => {
                progressDiv.style.display = 'none';
            }, 2000);
        };
        
        this.cinematicMode = true;
        this.cinematicTime = 0;
        this.videoRecorder.start();
        
        progressText.textContent = 'Recording video...';
        progressFill.style.width = '80%';
        
        const startTime = Date.now();
        const recordDuration = duration * 1000;
        
        const recordFrame = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / recordDuration;
            
            if (progress < 1) {
                this.cinematicTime = elapsed / 1000;
                this.updateCinematicCamera(this.cinematicTime);
                this.controls.update();
                this.renderer.render(this.scene, this.camera);
                
                // Composite 3D canvas with logo on every frame
                compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
                compositeCtx.drawImage(canvas, 0, 0);
                
                // Add logo
                const logoCanvas = this.logoCanvas || this.createLogoCanvas();
                if (logoCanvas) {
                    const logoSize = Math.min(compositeCanvas.width * 0.15, 200);
                    const logoX = compositeCanvas.width - logoSize - 20;
                    const logoY = compositeCanvas.height - logoSize * 0.3 - 20;
                    compositeCtx.drawImage(logoCanvas, logoX, logoY, logoSize, logoSize * 0.3);
                }
                
                progressFill.style.width = (80 + progress * 20) + '%';
                requestAnimationFrame(recordFrame);
            } else {
                this.videoRecorder.stop();
                this.cinematicMode = false;
                this.resetHighlights();
            }
        };
        
        recordFrame();
    }
    
    resetHighlights() {
        this.highlightedNodes.clear();
        this.nodeMeshes.forEach(mesh => {
            mesh.material.emissiveIntensity = 0.5;
            if (mesh.userData.row._isTopN) {
                mesh.material.emissive = new THREE.Color(0xffff00);
            } else {
                mesh.material.emissive = mesh.material.color;
            }
        });
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Update controls (disabled during cinematic mode)
        if (!this.cinematicMode) {
            this.controls.update();
        }
        
        // Gizmo removed - no longer updating position
        
        // Axis lines removed - only labels remain
        
        // Animate connections
        if (this.config.animateConnections) {
            this.connectionAnimationTime += 0.02;
            this.connectionLines.forEach((line, index) => {
                const opacity = 0.3 + Math.sin(this.connectionAnimationTime + index * 0.1) * 0.2;
                line.material.opacity = Math.max(0.1, opacity);
            });
        }
        
        // Animate nodes (pulse for highlighted nodes)
        const time = Date.now() / 500;
        this.nodeMeshes.forEach((mesh, index) => {
            if (this.highlightedNodes && this.highlightedNodes.has(mesh)) {
                const scale = 1 + Math.sin(time + index) * 0.15;
                mesh.scale.set(scale, scale, scale);
            } else if (mesh.userData.row._isTopN) {
                const scale = 1 + Math.sin(time + index) * 0.1;
                mesh.scale.set(scale, scale, scale);
            }
        });
        
        // Update logo overlay
        if (this.logoOverlay && this.logoCanvas) {
            this.updateLogoOverlay();
        }
        
        // Render
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new SculptrixApp();
});
