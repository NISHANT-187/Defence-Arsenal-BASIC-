/**
 * DEFENCE ARSENAL - 2D INTERACTIVE TACTICAL MAP
 * Renders GeoJSON boundaries, military bases, alliances, and operator highlights on HTML5 Canvas.
 */

class TacticalMap2D {
    constructor() {
        this.container = document.getElementById('canvas2d-map');
        this.canvas = null;
        this.ctx = null;
        
        this.geoData = null;
        this.basesData = [];
        this.countriesData = {};
        this.alliancesData = {};
        
        // Transform state (Pan & Zoom)
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.isDragging = false;
        this.startX = 0;
        this.startY = 0;
        
        // Selection & Hover states
        this.hoveredCountry = null;
        this.selectedCountryCode = null;
        this.highlightedCountries = []; // Country codes to highlight (alliances, operators)
        this.allianceColorMap = {};      // Map of country code -> Hex color
        this.basesVisible = false;
        
        // Boundary View settings
        this.boundaryView = 'international';
        this.disputedPOK = [
            [74.35, 32.30], [74.05, 32.85], [73.75, 33.15], [73.60, 33.80],
            [73.48, 34.35], [73.30, 34.90], [73.10, 35.45], [72.55, 36.15],
            [72.35, 36.60], [72.92, 36.72], [74.07, 36.84], [74.58, 37.02],
            [75.16, 37.13], [75.90, 36.67], [76.19, 35.90]
        ];
        this.disputedAksaiChin = [
            [76.19, 35.90], [77.84, 35.49], [78.91, 34.32], [79.40, 34.35],
            [80.20, 34.50], [80.35, 35.25], [80.00, 35.60], [79.25, 35.85],
            [78.50, 35.65]
        ];

        // Active focus point
        this.focusLat = 0;
        this.focusLon = 0;

        // Interaction callbacks
        this.onCountryClickCallback = null;
        this.onCountryHoverCallback = null;
    }

    /**
     * Start the canvas engine inside the HTML container.
     */
    init(geoData, basesData, countriesData, alliancesData) {
        if (!this.container) return;
        
        this.geoData = geoData;
        this.basesData = basesData;
        this.countriesData = countriesData;
        this.alliancesData = alliancesData;

        // Create canvas
        this.canvas = document.createElement('canvas');
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.container.appendChild(this.canvas);
        
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();

        // Position map centered
        this.resetView();

        // Binders
        window.addEventListener('resize', this.resizeCanvas.bind(this));
        this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
        this.canvas.addEventListener('mouseleave', this.onMouseLeave.bind(this));
        this.canvas.addEventListener('wheel', this.onWheel.bind(this));
        this.canvas.addEventListener('click', this.onClick.bind(this));

        // Start draw loop
        this.draw();
        console.log("2D Tactical Map Initialized.");
    }

    resetView() {
        this.zoom = 1.0;
        this.panX = this.canvas.width / 2;
        this.panY = this.canvas.height / 2;
    }

    resizeCanvas() {
        if (!this.canvas) return;
        const rect = this.container.getBoundingClientRect();
        
        // Retain current center point before resize
        const prevCenterX = (this.canvas.width / 2 - this.panX) / this.zoom;
        const prevCenterY = (this.canvas.height / 2 - this.panY) / this.zoom;

        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        // Restore center
        this.panX = this.canvas.width / 2 - prevCenterX * this.zoom;
        this.panY = this.canvas.height / 2 - prevCenterY * this.zoom;
    }

    /**
     * Converts Latitude and Longitude to Pixel Coordinates
     */
    latLonToXY(lat, lon) {
        // Standard Equirectangular Projection
        const x = (lon / 360) * this.canvas.width;
        const y = (-lat / 180) * (this.canvas.width / 2); // aspect ratio matches sphere circumference

        return {
            x: x * this.zoom + this.panX,
            y: y * this.zoom + this.panY
        };
    }

    /**
     * Converts Pixel coordinates back to Latitude and Longitude
     */
    xyToLatLon(x, y) {
        const lx = (x - this.panX) / this.zoom;
        const ly = (y - this.panY) / this.zoom;

        const lon = (lx / this.canvas.width) * 360;
        const lat = -(ly / (this.canvas.width / 2)) * 180;

        return { lat: lat, lon: lon };
    }

    /**
     * Centers the map camera on a specific Lat-Lon point
     */
    focusOnCoordinates(lat, lon, zoomLevel = 1.8) {
        this.zoom = zoomLevel;
        
        // Calculate XY of point at zoom = 1, pan = 0
        const x = (lon / 360) * this.canvas.width;
        const y = (-lat / 180) * (this.canvas.width / 2);

        // Calculate offset to place that point in the center of the viewport
        this.panX = this.canvas.width / 2 - x * this.zoom;
        this.panY = this.canvas.height / 2 - y * this.zoom;
    }

    /**
     * Point-in-polygon check logic (ray-casting algorithm)
     */
    isPointInPolygon(point, vs) {
        const x = point[0], y = point[1];
        let inside = false;
        for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
            const xi = vs[i][0], yi = vs[i][1];
            const xj = vs[j][0], yj = vs[j][1];
            const intersect = ((yi > y) !== (yj > y))
                && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    /**
     * Evaluates which country is currently hovered
     */
    getCountryAtPosition(x, y) {
        if (!this.geoData) return null;
        
        const geo = this.xyToLatLon(x, y);
        const lat = geo.lat;
        const lon = geo.lon;

        // Check disputed regions first
        if (this.isPointInPolygon([lon, lat], this.disputedPOK)) {
            return { NAME: "Gilgit-Baltistan & Azad Kashmir", ISO_A3: "POK", isDisputed: true };
        }
        if (this.isPointInPolygon([lon, lat], this.disputedAksaiChin)) {
            return { NAME: "Aksai Chin", ISO_A3: "AKS", isDisputed: true };
        }

        for (const feature of this.geoData.features) {
            const geom = feature.geometry;
            const props = feature.properties;
            
            if (geom.type === "Polygon") {
                if (this.isPointInPolygon([lon, lat], geom.coordinates[0])) {
                    return props;
                }
            } else if (geom.type === "MultiPolygon") {
                for (const poly of geom.coordinates) {
                    if (this.isPointInPolygon([lon, lat], poly[0])) {
                        return props;
                    }
                }
            }
        }
        return null;
    }

    /* ==========================================================================
       MAP DRAG / PAN & ZOOM EVENT LISTENERS
       ========================================================================== */
    onMouseDown(e) {
        this.isDragging = true;
        this.startX = e.clientX - this.panX;
        this.startY = e.clientY - this.panY;
        this.canvas.style.cursor = 'grabbing';
    }

    onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (this.isDragging) {
            this.panX = e.clientX - this.startX;
            this.panY = e.clientY - this.startY;
        } else {
            // Track country hover
            const hover = this.getCountryAtPosition(mx, my);
            if (hover) {
                document.body.classList.add('cursor-hover');
                if (!this.hoveredCountry || this.hoveredCountry.ISO_A3 !== hover.ISO_A3) {
                    this.hoveredCountry = hover;
                    if (this.onCountryHoverCallback) {
                        this.onCountryHoverCallback(hover.NAME, hover.ISO_A3, e.clientX, e.clientY, hover.isDisputed);
                    }
                }
            } else {
                document.body.classList.remove('cursor-hover');
                if (this.hoveredCountry) {
                    this.hoveredCountry = null;
                    if (this.onCountryHoverCallback) this.onCountryHoverCallback(null);
                }
            }
        }
    }

    onMouseUp() {
        this.isDragging = false;
        this.canvas.style.cursor = 'none'; // reset to tactical cursor
    }

    onMouseLeave() {
        this.isDragging = false;
        this.hoveredCountry = null;
        if (this.onCountryHoverCallback) this.onCountryHoverCallback(null);
    }

    onWheel(e) {
        e.preventDefault();
        const zoomFactor = 1.1;
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Get coordinates under mouse at current zoom
        const lx = (mouseX - this.panX) / this.zoom;
        const ly = (mouseY - this.panY) / this.zoom;

        if (e.deltaY < 0) {
            this.zoom = Math.min(this.zoom * zoomFactor, 12.0);
        } else {
            this.zoom = Math.max(this.zoom / zoomFactor, 0.8);
        }

        // Adjust pan to keep same coordinates under mouse
        this.panX = mouseX - lx * this.zoom;
        this.panY = mouseY - ly * this.zoom;
    }

    onClick(e) {
        // Prevent click trigger on drag release
        if (Math.abs((e.clientX - this.startX) - this.panX) > 5) return;

        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        const clicked = this.getCountryAtPosition(mx, my);
        if (clicked && this.onCountryClickCallback) {
            if (clicked.isDisputed) {
                if (this.boundaryView === 'india') {
                    this.onCountryClickCallback("India", "IND");
                }
            } else {
                this.onCountryClickCallback(clicked.NAME, clicked.ISO_A3);
            }
        }
    }

    /* ==========================================================================
       CANVAS DRAW LOOP
       ========================================================================== */
    draw() {
        if (!this.ctx) return;
        
        requestAnimationFrame(this.draw.bind(this));

        // Clear canvas
        this.ctx.fillStyle = '#050505'; // Deep Black
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw HUD grid lines in background
        this.drawGrid();

        if (this.geoData) {
            // 1. Draw Landmass Base
            this.drawGeom(false);

            // 2. Draw Highlights (Alliances, Operators, Selections)
            this.drawHighlights();

            // 3. Draw Disputed Regions Shading overlays
            this.drawDisputedOverlays();

            // 4. Draw Country Outlines (Borders)
            this.drawGeom(true);

            // 5. Draw Disputed Border Lines
            this.drawDisputedBorders();
        }

        // 4. Draw Military base installations
        if (this.basesVisible) {
            this.drawBases();
        }
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 217, 255, 0.03)';
        this.ctx.lineWidth = 1;

        // Draw vertical longitudinal lines
        const step = 15;
        for (let lon = -180; lon <= 180; lon += step) {
            const start = this.latLonToXY(90, lon);
            const end = this.latLonToXY(-90, lon);
            this.ctx.beginPath();
            this.ctx.moveTo(start.x, start.y);
            this.ctx.lineTo(end.x, end.y);
            this.ctx.stroke();
        }

        // Draw horizontal latitudinal lines
        for (let lat = -90; lat <= 90; lat += step) {
            const start = this.latLonToXY(lat, -180);
            const end = this.latLonToXY(lat, 180);
            this.ctx.beginPath();
            this.ctx.moveTo(start.x, start.y);
            this.ctx.lineTo(end.x, end.y);
            this.ctx.stroke();
        }
    }

    /**
     * Draw base landmasses or boundaries
     */
    drawGeom(isBorderOnly) {
        this.ctx.lineWidth = Math.max(0.6, 1.2 / this.zoom);

        this.geoData.features.forEach(feature => {
            const geom = feature.geometry;
            const code = feature.properties.ISO_A3;
            
            // Skip selected country or active highlights if drawing base (drawn on highlight pass instead)
            if (!isBorderOnly && (code === this.selectedCountryCode || this.highlightedCountries.includes(code))) {
                return;
            }

            this.ctx.beginPath();
            if (geom.type === "Polygon") {
                this.drawPolygon(geom.coordinates[0]);
            } else if (geom.type === "MultiPolygon") {
                geom.coordinates.forEach(poly => this.drawPolygon(poly[0]));
            }

            if (isBorderOnly) {
                // Border lines
                this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
                this.ctx.stroke();
            } else {
                // Landmass fill
                this.ctx.fillStyle = '#111111'; // Steel gray land
                this.ctx.fill();
            }
        });
    }

    /**
     * Highlights countries (e.g. operators of selected asset, alliance memberships, selection)
     */
    drawHighlights() {
        this.geoData.features.forEach(feature => {
            const code = feature.properties.ISO_A3;
            const isSelected = code === this.selectedCountryCode;
            const isHighlighted = this.highlightedCountries.includes(code);

            if (!isSelected && !isHighlighted) return;

            const geom = feature.geometry;
            this.ctx.beginPath();
            if (geom.type === "Polygon") {
                this.drawPolygon(geom.coordinates[0]);
            } else if (geom.type === "MultiPolygon") {
                geom.coordinates.forEach(poly => this.drawPolygon(poly[0]));
            }

            // Fill color
            if (isSelected) {
                this.ctx.fillStyle = 'rgba(0, 217, 255, 0.15)'; // Selected country (tactical cyan glow)
            } else if (this.allianceColorMap[code]) {
                // Alliance color map
                this.ctx.fillStyle = this.allianceColorMap[code];
            } else {
                this.ctx.fillStyle = 'rgba(0, 255, 136, 0.12)'; // Operators/generic highlighted (military green glow)
            }
            this.ctx.fill();

            // Highlight border lines
            if (isSelected) {
                this.ctx.strokeStyle = 'rgba(0, 217, 255, 0.8)';
                this.ctx.lineWidth = Math.max(1.5, 2.0 / this.zoom);
            } else if (this.allianceColorMap[code]) {
                this.ctx.strokeStyle = this.allianceColorMap[code].replace('0.2', '0.8').replace('0.25', '0.8');
                this.ctx.lineWidth = Math.max(1.0, 1.5 / this.zoom);
            } else {
                this.ctx.strokeStyle = 'rgba(0, 255, 136, 0.7)';
                this.ctx.lineWidth = Math.max(1.0, 1.5 / this.zoom);
            }
            this.ctx.stroke();
        });

        // Hover highlight overlay
        if (this.hoveredCountry) {
            const hoverCode = this.hoveredCountry.ISO_A3;
            const feature = this.geoData.features.find(f => f.properties.ISO_A3 === hoverCode);
            if (feature) {
                const geom = feature.geometry;
                this.ctx.beginPath();
                if (geom.type === "Polygon") {
                    this.drawPolygon(geom.coordinates[0]);
                } else if (geom.type === "MultiPolygon") {
                    geom.coordinates.forEach(poly => this.drawPolygon(poly[0]));
                }
                this.ctx.strokeStyle = 'rgba(0, 255, 136, 0.8)';
                this.ctx.lineWidth = Math.max(1.5, 2.2 / this.zoom);
                this.ctx.stroke();
            }
        }
    }

    drawPath(points, close = true) {
        if (!points || points.length === 0) return;
        const start = this.latLonToXY(points[0][1], points[0][0]);
        this.ctx.moveTo(start.x, start.y);
        for (let i = 1; i < points.length; i++) {
            const pt = this.latLonToXY(points[i][1], points[i][0]);
            this.ctx.lineTo(pt.x, pt.y);
        }
        if (close) this.ctx.closePath();
    }

    drawDisputedOverlays() {
        const view = this.boundaryView || 'international';
        
        this.ctx.save();
        if (view === 'international') {
            // Neutral disputed-region overlay: subtle orange shading
            this.ctx.fillStyle = 'rgba(255, 150, 0, 0.04)';
            this.ctx.beginPath();
            this.drawPath(this.disputedPOK, true);
            this.ctx.fill();
            
            this.ctx.beginPath();
            this.drawPath(this.disputedAksaiChin, true);
            this.ctx.fill();
        } else {
            // India Official View: Claimed territory shading
            this.ctx.fillStyle = 'rgba(0, 217, 255, 0.05)';
            this.ctx.beginPath();
            this.drawPath(this.disputedPOK, true);
            this.ctx.fill();
            
            this.ctx.beginPath();
            this.drawPath(this.disputedAksaiChin, true);
            this.ctx.fill();
        }
        this.ctx.restore();
    }

    drawDisputedBorders() {
        const view = this.boundaryView || 'international';
        
        this.ctx.save();
        if (view === 'international') {
            // Disputed Boundary: Dashed Tactical Line
            this.ctx.setLineDash([4, 4]);
            this.ctx.strokeStyle = 'rgba(255, 150, 0, 0.35)';
            this.ctx.lineWidth = Math.max(1.0, 1.5 / this.zoom);
            
            this.ctx.beginPath();
            this.drawPath(this.disputedPOK, true);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.drawPath(this.disputedAksaiChin, true);
            this.ctx.stroke();
        } else {
            // Claimed Boundary: Solid Highlight Line
            this.ctx.setLineDash([]);
            this.ctx.strokeStyle = 'rgba(0, 217, 255, 0.4)';
            this.ctx.lineWidth = Math.max(1.0, 1.8 / this.zoom);
            
            this.ctx.beginPath();
            this.drawPath(this.disputedPOK, true);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.drawPath(this.disputedAksaiChin, true);
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    drawPolygon(coordinates) {
        if (coordinates.length === 0) return;
        const first = this.latLonToXY(coordinates[0][1], coordinates[0][0]);
        this.ctx.moveTo(first.x, first.y);
        for (let i = 1; i < coordinates.length; i++) {
            const pt = this.latLonToXY(coordinates[i][1], coordinates[i][0]);
            this.ctx.lineTo(pt.x, pt.y);
        }
        this.ctx.closePath();
    }

    /**
     * Draw military bases dot points layer
     */
    drawBases() {
        const dotSize = Math.max(2, 4 * this.zoom);
        
        this.basesData.forEach(base => {
            // Draw bases only if relevant country is loaded or general zoom level is high enough
            const pt = this.latLonToXY(base.lat, base.lon);

            // Skip bases out of viewport bounds
            if (pt.x < 0 || pt.x > this.canvas.width || pt.y < 0 || pt.y > this.canvas.height) return;

            let color = '#00D9FF'; // Default tactical cyan
            if (base.type === 'naval') color = '#00FF88'; // Green
            if (base.type === 'strategic') color = '#FF3D3D'; // Red
            if (base.type === 'spaceport') color = '#FFB347'; // Orange

            // Draw base core dot
            this.ctx.fillStyle = color;
            this.ctx.beginPath();
            this.ctx.arc(pt.x, pt.y, dotSize / 2, 0, Math.PI * 2);
            this.ctx.fill();

            // Draw outer scanning indicator ring
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = 0.5;
            this.ctx.beginPath();
            this.ctx.arc(pt.x, pt.y, dotSize * 1.5, 0, Math.PI * 2);
            this.ctx.stroke();
        });
    }
}

const Map2D = new TacticalMap2D();
