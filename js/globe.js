/**
 * DEFENCE ARSENAL - 3D INTERACTIVE TACTICAL GLOBE
 * Renders Earth coordinates, borders from GeoJSON, base installations, and alliance highlights.
 */

class TacticalGlobe {
    constructor() {
        this.container = document.getElementById('canvas3d-globe');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        this.globeRadius = 100;
        this.globeMesh = null;
        this.starsMesh = null;
        this.atmosphereMesh = null;

        this.geoData = null;
        this.basesData = [];
        
        // Groups for clean layout toggling
        this.bordersGroup = new THREE.Group();
        this.basesGroup = new THREE.Group();
        this.highlightGroup = new THREE.Group();

        this.pulseRings = []; // Animated rings
        this.pinMeshes = [];  // Raycasting targets
        this.countryLineMaps = {}; // ISO_A3 -> Array of Three.Line
        
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        // Hover/selection states
        this.hoveredCountryCode = null;
        this.selectedCountryCode = null;
        this.highlightedCountries = [];
        this.allianceColorMap = {};
        
        // Element bindings
        this.popupEl = document.getElementById('globe-popup');
        this.coordsEl = document.getElementById('popup-coords');
        this.sectorEl = document.getElementById('popup-sector');
        this.typeEl = document.getElementById('popup-type');
        this.intelEl = document.getElementById('popup-intel');
        this.navLatEl = document.getElementById('globe-lat');
        this.navLonEl = document.getElementById('globe-lon');

        this.onCountryClickCallback = null;
    }

    /**
     * Start the WebGL view inside the HTML wrapper.
     */
    init(geoData, basesData) {
        if (!this.container) return;

        this.geoData = geoData;
        this.basesData = basesData;

        // Scene
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x050505, 0.0015);

        // Camera
        this.camera = new THREE.PerspectiveCamera(45, this.container.clientWidth / this.container.clientHeight, 1, 1000);
        this.camera.position.set(0, 0, 260);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        // OrbitControls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 120;
        this.controls.maxDistance = 450;
        this.controls.enablePan = false;

        // Lighting
        const ambient = new THREE.AmbientLight(0x0f2535, 1.5);
        this.scene.add(ambient);

        const dirLight = new THREE.DirectionalLight(0x00D9FF, 1.2);
        dirLight.position.set(5, 3, 5);
        this.scene.add(dirLight);

        // Build base assets
        this.createStars();
        this.createBaseGlobe();
        this.createAtmosphereGlow();

        // Build layers
        this.scene.add(this.bordersGroup);
        this.scene.add(this.basesGroup);
        this.scene.add(this.highlightGroup);

        this.plotGeoJsonBorders();
        this.plotMilitaryBases();

        // Listeners
        window.addEventListener('resize', this.onWindowResize.bind(this));
        this.container.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.container.addEventListener('click', this.onClick.bind(this));

        // Start rendering loops
        this.animate();
        console.log("3D Tactical Globe Initialized.");
    }

    createStars() {
        const starCount = 800;
        const geom = new THREE.BufferGeometry();
        const positions = new Float32Array(starCount * 3);

        for (let i = 0; i < starCount; i++) {
            const r = 350 + Math.random() * 100;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2.0 * Math.random() - 1.0);

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
        }

        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({ color: 0x00D9FF, size: 1.0, transparent: true, opacity: 0.4 });
        this.starsMesh = new THREE.Points(geom, mat);
        this.scene.add(this.starsMesh);
    }

    createBaseGlobe() {
        // Semi-transparent sphere with coordinates mapping grid
        const geom = new THREE.SphereGeometry(this.globeRadius, 64, 48);
        const mat = new THREE.MeshPhongMaterial({
            color: 0x02070f,
            emissive: 0x00050a,
            specular: 0x05202a,
            shininess: 5,
            transparent: true,
            opacity: 0.9
        });
        this.globeMesh = new THREE.Mesh(geom, mat);
        this.scene.add(this.globeMesh);

        // Add 3D Grid lines cage overlay
        const gridGeom = new THREE.SphereGeometry(this.globeRadius + 0.2, 36, 24);
        const gridMat = new THREE.MeshBasicMaterial({
            color: 0x00D9FF,
            wireframe: true,
            transparent: true,
            opacity: 0.08
        });
        const gridCage = new THREE.Mesh(gridGeom, gridMat);
        this.globeMesh.add(gridCage);
    }

    createAtmosphereGlow() {
        const geom = new THREE.SphereGeometry(this.globeRadius + 5, 32, 32);
        const mat = new THREE.MeshBasicMaterial({
            color: 0x00D9FF,
            transparent: true,
            opacity: 0.05,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending
        });
        this.atmosphereMesh = new THREE.Mesh(geom, mat);
        this.scene.add(this.atmosphereMesh);
    }

    /**
     * Converts Geo-coordinates to 3D Cartesian coordinates vectors.
     */
    latLonToVector3(lat, lon, radius) {
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);
        
        const x = -(radius * Math.sin(phi) * Math.sin(theta));
        const y = radius * Math.cos(phi);
        const z = radius * Math.sin(phi) * Math.cos(theta);
        
        return new THREE.Vector3(x, y, z);
    }

    /**
     * Converts Vector coordinates back to geo-coordinates
     */
    vector3ToLatLon(vec) {
        const rad = vec.length();
        const lat = 90 - (Math.acos(vec.y / rad) * 180 / Math.PI);
        let lon = ((Math.atan2(-vec.x, vec.z) * 180 / Math.PI) - 180);
        if (lon < -180) lon += 360;
        return { lat: lat.toFixed(3), lon: lon.toFixed(3) };
    }

    /**
     * Draw boundaries lines in 3D using GeoJSON coordinate rings
     */
    plotGeoJsonBorders() {
        if (!this.geoData) return;

        this.geoData.features.forEach(feature => {
            const code = feature.properties.ISO_A3;
            const geom = feature.geometry;

            this.countryLineMaps[code] = [];

            const drawRing = (coords) => {
                const points = [];
                coords.forEach(coord => {
                    const vec = this.latLonToVector3(coord[1], coord[0], this.globeRadius + 0.3);
                    points.push(vec);
                });
                
                const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
                const lineMat = new THREE.LineBasicMaterial({
                    color: 0x223344,
                    transparent: true,
                    opacity: 0.3
                });
                const line = new THREE.Line(lineGeom, lineMat);
                line.userData = { code: code, feature: feature };
                this.bordersGroup.add(line);
                this.countryLineMaps[code].push(line);
            };

            if (geom.type === "Polygon") {
                drawRing(geom.coordinates[0]);
            } else if (geom.type === "MultiPolygon") {
                geom.coordinates.forEach(poly => drawRing(poly[0]));
            }
        });
    }

    /**
     * Focus the camera onto target coordinates with a smooth pan and zoom
     */
    rotateToCountry(lat, lon, zoomFactor = 175) {
        const targetVec = this.latLonToVector3(lat, lon, zoomFactor);
        
        gsap.to(this.camera.position, {
            x: targetVec.x,
            y: targetVec.y,
            z: targetVec.z,
            duration: 1.5,
            ease: "power2.out",
            onUpdate: () => this.controls.update()
        });
    }

    /**
     * Plot military bases as coordinate pins in 3D
     */
    plotMilitaryBases() {
        if (!this.basesData) return;

        this.basesData.forEach(base => {
            const vec = this.latLonToVector3(base.lat, base.lon, this.globeRadius);

            let color = 0x00D9FF; // Default cyan
            if (base.type === 'naval') color = 0x00FF88; // Green
            if (base.type === 'strategic') color = 0xFF3D3D; // Red
            if (base.type === 'spaceport') color = 0xFFB347; // Orange

            const pinGroup = new THREE.Group();
            pinGroup.position.copy(vec);

            // Orient pin perpendicular to Earth surface
            const dir = vec.clone().normalize();
            pinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

            // Cone base geometry pin
            const pinGeom = new THREE.ConeGeometry(0.5, 3.0, 4);
            pinGeom.translate(0, 1.5, 0);
            const pinMat = new THREE.MeshBasicMaterial({ color: color });
            const pinMesh = new THREE.Mesh(pinGeom, pinMat);
            pinMesh.userData = { base: base };
            pinGroup.add(pinMesh);

            this.basesGroup.add(pinGroup);
            this.pinMeshes.push(pinMesh);
        });
    }

    /**
     * Highlights borders of a country code
     */
    highlightCountry(code, colorHex = 0x00FF88, opacity = 0.8) {
        const lines = this.countryLineMaps[code];
        if (lines) {
            lines.forEach(line => {
                line.material.color.setHex(colorHex);
                line.material.opacity = opacity;
            });
        }
    }

    /**
     * Reset highlighted boundaries to default states
     */
    resetBorders() {
        Object.keys(this.countryLineMaps).forEach(code => {
            const lines = this.countryLineMaps[code];
            const isSelected = code === this.selectedCountryCode;
            const isHighlighted = this.highlightedCountries.includes(code);

            lines.forEach(line => {
                if (isSelected) {
                    line.material.color.setHex(0x00D9FF);
                    line.material.opacity = 0.9;
                } else if (isHighlighted) {
                    const allianceColor = this.allianceColorMap[code];
                    const col = allianceColor ? parseInt(allianceColor.replace('#', '0x')) : 0x00FF88;
                    line.material.color.setHex(col);
                    line.material.opacity = 0.7;
                } else {
                    line.material.color.setHex(0x223344);
                    line.material.opacity = 0.3;
                }
            });
        });
    }

    /**
     * Toggles highlight groups from operator/alliance settings
     */
    setHighlightedCountries(countryCodes, colorMap = {}) {
        this.highlightedCountries = countryCodes;
        this.allianceColorMap = colorMap;
        this.resetBorders();
    }

    setSelectedCountry(code) {
        this.selectedCountryCode = code;
        this.resetBorders();
    }

    onMouseMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);

        // 1. Trace latitude/longitude on sphere surface for telemetry readouts
        const sphereHits = this.raycaster.intersectObject(this.globeMesh);
        if (sphereHits.length > 0) {
            const geo = this.vector3ToLatLon(sphereHits[0].point);
            this.navLatEl.innerText = geo.lat;
            this.navLonEl.innerText = geo.lon;
        }

        // 2. Raycast military base pins
        const pinHits = this.raycaster.intersectObjects(this.pinMeshes);
        if (pinHits.length > 0) {
            document.body.classList.add('cursor-hover');
            const data = pinHits[0].object.userData.base;

            this.coordsEl.innerText = `${data.lat}° N, ${data.lon}° W`;
            this.sectorEl.innerText = data.country;
            this.typeEl.innerText = data.name;
            this.intelEl.innerText = data.type.toUpperCase();

            // Calculate 2D Screen position to align floating popup card
            const vector = pinHits[0].object.parent.position.clone().project(this.camera);
            const x = (vector.x * .5 + .5) * rect.width;
            const y = -(vector.y * .5 - .5) * rect.height;

            this.popupEl.style.left = `${x + 20}px`;
            this.popupEl.style.top = `${y - 40}px`;
            this.popupEl.classList.remove('hidden');
            return;
        } else {
            this.popupEl.classList.add('hidden');
        }

        // 3. Raycast country borders to hover-highlight
        const borderHits = this.raycaster.intersectObjects(this.bordersGroup.children);
        if (borderHits.length > 0) {
            document.body.classList.add('cursor-hover');
            const hoverCode = borderHits[0].object.userData.code;
            if (this.hoveredCountryCode !== hoverCode) {
                this.resetBorders();
                this.hoveredCountryCode = hoverCode;
                this.highlightCountry(hoverCode, 0x00FF88, 0.95);
            }
        } else {
            document.body.classList.remove('cursor-hover');
            if (this.hoveredCountryCode) {
                this.hoveredCountryCode = null;
                this.resetBorders();
            }
        }
    }

    onClick() {
        TacticalAudio.init();

        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Click base pin
        const pinHits = this.raycaster.intersectObjects(this.pinMeshes);
        if (pinHits.length > 0) {
            const data = pinHits[0].object.userData.base;
            if (data.type === 'strategic') {
                TacticalAudio.playAlert();
            } else {
                TacticalAudio.playPing();
            }
            return;
        }

        // Click border (triggers country selection)
        const borderHits = this.raycaster.intersectObjects(this.bordersGroup.children);
        if (borderHits.length > 0) {
            const code = borderHits[0].object.userData.code;
            const name = borderHits[0].object.userData.feature.properties.NAME;
            if (this.onCountryClickCallback) {
                this.onCountryClickCallback(name, code);
            }
            TacticalAudio.playPing();
        } else {
            TacticalAudio.playClick();
        }
    }

    onWindowResize() {
        if (!this.container || !this.renderer) return;
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        // Slow rotate Earth base globe
        if (this.globeMesh && !this.selectedCountryCode) {
            this.globeMesh.rotation.y += 0.0008;
            this.bordersGroup.rotation.y += 0.0008;
            this.basesGroup.rotation.y += 0.0008;
        } else if (this.selectedCountryCode) {
            // Stop rotation if country selected
            this.globeMesh.rotation.y = 0;
            this.bordersGroup.rotation.y = 0;
            this.basesGroup.rotation.y = 0;
        }

        // Spin stars background
        if (this.starsMesh) {
            this.starsMesh.rotation.y -= 0.0001;
        }

        this.controls.update();
        if (this.renderer) {
            this.renderer.render(this.scene, this.camera);
        }
    }
}

// Global single instance of globe viewer
const globe = new TacticalGlobe();

