/**
 * DEFENCE ARSENAL - SATELLITE COMMAND VISUALIZATION
 * Renders LEO, MEO, and GEO orbital tracks, tracks satellite telemetry, and binds sidebar events.
 */

class SatelliteOrbitalTracker {
    constructor() {
        this.container = document.getElementById('canvas3d-satellites');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        this.earthRadius = 35;
        this.earthMesh = null;
        this.orbitLines = [];
        this.satMeshes = [];
        
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        this.activeFilter = 'all';
    }

    /**
     * Set up the space environment scene.
     */
    init() {
        if (!this.container) return;

        // Scene
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x02070f, 0.002);

        // Camera
        this.camera = new THREE.PerspectiveCamera(45, this.container.clientWidth / this.container.clientHeight, 1, 1000);
        this.camera.position.set(120, 100, 180);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        // Controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 60;
        this.controls.maxDistance = 350;

        // Ambient glow
        const ambient = new THREE.AmbientLight(0x0f2535, 1.5);
        this.scene.add(ambient);

        const pointLight = new THREE.PointLight(0x00D9FF, 2, 300);
        pointLight.position.set(0, 0, 0); // Earth glows from core
        this.scene.add(pointLight);

        // Build items
        this.createSpaceStars();
        this.createSpaceEarth();
        this.buildSatelliteOrbits();

        // Listeners
        window.addEventListener('resize', this.onWindowResize.bind(this));
        this.container.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.container.addEventListener('click', this.onClick.bind(this));

        // Start Loop
        this.animate();
        console.log("3D Satellite Command Tracker Initialized.");
    }

    /**
     * Draw particle grid space environment
     */
    createSpaceStars() {
        const starCount = 600;
        const geom = new THREE.BufferGeometry();
        const positions = new Float32Array(starCount * 3);

        for (let i = 0; i < starCount; i++) {
            const r = 200 + Math.random() * 150;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2.0 * Math.random() - 1.0);

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
        }

        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({ color: 0x00D9FF, size: 1.0, transparent: true, opacity: 0.5 });
        const stars = new THREE.Points(geom, mat);
        this.scene.add(stars);
    }

    /**
     * Renders a glowing wireframe Earth sphere representing core tracker
     */
    createSpaceEarth() {
        // Inner core
        const coreGeom = new THREE.SphereGeometry(this.earthRadius, 24, 24);
        const coreMat = new THREE.MeshBasicMaterial({
            color: 0x051a2e,
            wireframe: true,
            transparent: true,
            opacity: 0.4
        });
        this.earthMesh = new THREE.Mesh(coreGeom, coreMat);
        this.scene.add(this.earthMesh);

        // Ring outlines
        const ringGeom = new THREE.RingGeometry(this.earthRadius + 2, this.earthRadius + 2.5, 32);
        ringGeom.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x00D9FF, side: THREE.DoubleSide, transparent: true, opacity: 0.15 });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        this.earthMesh.add(ring);
    }

    /**
     * Iterates over satellitesData to draw orbit paths and satellite nodes
     */
    buildSatelliteOrbits() {
        // Clear previous meshes
        this.satMeshes.forEach(m => this.scene.remove(m));
        this.orbitLines.forEach(l => this.scene.remove(l));
        this.satMeshes = [];
        this.orbitLines = [];

        satellitesData.forEach((data, index) => {
            // Check filters
            if (this.activeFilter !== 'all' && data.type !== this.activeFilter) return;

            // Map orbital radius by classification
            let orbitRadius = this.earthRadius + 25 + (index * 12);
            if (data.orbit === 'LEO') orbitRadius = this.earthRadius + 15 + (index * 6);
            if (data.orbit === 'MEO') orbitRadius = this.earthRadius + 45 + (index * 8);
            if (data.orbit === 'GEO') orbitRadius = this.earthRadius + 90 + (index * 12);

            const speed = 0.003 - (index * 0.0003);
            const tilt = (index * 0.35) - 0.7; // Tilted inclination path
            const angleOffset = index * (Math.PI / 3);

            // Draw track line
            const pointsCount = 120;
            const points = [];
            for (let i = 0; i <= pointsCount; i++) {
                const step = (i / pointsCount) * Math.PI * 2;
                const tx = orbitRadius * Math.cos(step);
                const ty = orbitRadius * Math.sin(step) * Math.sin(tilt);
                const tz = orbitRadius * Math.sin(step) * Math.cos(tilt);
                points.push(new THREE.Vector3(tx, ty, tz));
            }
            const trackGeom = new THREE.BufferGeometry().setFromPoints(points);
            const trackMat = new THREE.LineBasicMaterial({
                color: 0x00D9FF,
                transparent: true,
                opacity: 0.15
            });
            const orbitLine = new THREE.Line(trackGeom, trackMat);
            orbitLine.userData = { id: index };
            this.scene.add(orbitLine);
            this.orbitLines.push(orbitLine);

            // Create satellite object body
            const satGroup = new THREE.Group();
            
            // Sat core cylinder
            const bodyGeom = new THREE.CylinderGeometry(1.5, 1.5, 4, 8);
            const bodyMat = new THREE.MeshPhongMaterial({ color: data.color, specular: 0xffffff, shininess: 30 });
            const satCore = new THREE.Mesh(bodyGeom, bodyMat);
            satCore.rotateX(Math.PI / 2);
            satGroup.add(satCore);

            // Solar panels wings
            const panelGeom = new THREE.BoxGeometry(10, 2.5, 0.2);
            const panelMat = new THREE.MeshPhongMaterial({ color: 0x052e4f, emissive: 0x00FF88, emissiveIntensity: 0.2 });
            const panels = new THREE.Mesh(panelGeom, panelMat);
            satGroup.add(panels);

            // Uplink antenna dish
            const dishGeom = new THREE.ConeGeometry(1.8, 2, 8);
            const dishMat = new THREE.MeshBasicMaterial({ color: 0xdddddd });
            const dish = new THREE.Mesh(dishGeom, dishMat);
            dish.position.z = 2.5;
            dish.rotateX(Math.PI / 2);
            satGroup.add(dish);

            // Store references
            satGroup.userData = {
                data: data,
                index: index,
                radius: orbitRadius,
                tilt: tilt,
                speed: speed,
                angle: angleOffset,
                orbitLineRef: orbitLine
            };

            this.scene.add(satGroup);
            this.satMeshes.push(satGroup);
        });
    }

    /**
     * Sets active filter categories (spy, nav, comm) and re-plots orbits
     */
    setFilter(category) {
        this.activeFilter = category;
        this.buildSatelliteOrbits();
    }

    /**
     * Select satellite programmatically via code (updates charts and telemetry logs)
     */
    selectSatellite(index) {
        const sat = this.satMeshes.find(s => s.userData.index === index);
        if (sat) {
            // Reset orbit lines color
            this.orbitLines.forEach(line => {
                line.material.color.setHex(0x00D9FF);
                line.material.opacity = 0.15;
            });

            // Highlight selected satellite's orbit
            const line = sat.userData.orbitLineRef;
            if (line) {
                line.material.color.setHex(0x00FF88);
                line.material.opacity = 0.6;
            }

            // Update telemetry details card
            const d = sat.userData.data;
            document.getElementById('sat-name').innerText = d.name;
            document.getElementById('sat-class').innerText = `${d.type.toUpperCase()} / ${d.orbit}`;
            document.getElementById('sat-apogee').innerText = d.altitude;
            document.getElementById('sat-velocity').innerText = d.velocity;
            
            const sigEl = document.getElementById('sat-signal');
            sigEl.innerText = d.signal;
            sigEl.className = "pulse-text " + (d.status === 'Operational' ? 'text-green' : 'text-red animate-pulse');

            // Play scan sound
            TacticalAudio.playScan();

            // Camera target tracking
            gsap.to(this.controls.target, {
                x: sat.position.x,
                y: sat.position.y,
                z: sat.position.z,
                duration: 1.0,
                onUpdate: () => this.controls.update()
            });
        }
    }

    /**
     * Mouse Hover tracking
     */
    onMouseMove(event) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        // Raycast sat groups
        const intersects = [];
        this.satMeshes.forEach(group => {
            const hits = this.raycaster.intersectObjects(group.children);
            if (hits.length > 0) {
                intersects.push({ group: group, hit: hits[0] });
            }
        });

        if (intersects.length > 0) {
            document.body.classList.add('cursor-hover');
        } else {
            document.body.classList.remove('cursor-hover');
        }
    }

    /**
     * Click to select satellite
     */
    onClick() {
        this.raycaster.setFromCamera(this.mouse, this.camera);
        
        const intersects = [];
        this.satMeshes.forEach(group => {
            const hits = this.raycaster.intersectObjects(group.children);
            if (hits.length > 0) {
                intersects.push(group);
            }
        });

        if (intersects.length > 0) {
            const index = intersects[0].userData.index;
            this.selectSatellite(index);
            
            // Highlight item in list sidebar
            const items = document.querySelectorAll('.satellite-item');
            items.forEach(el => {
                if (parseInt(el.getAttribute('data-sat-index')) === index) {
                    el.classList.add('active');
                    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                } else {
                    el.classList.remove('active');
                }
            });
        } else {
            TacticalAudio.playClick();
        }
    }

    /**
     * Resize
     */
    onWindowResize() {
        if (!this.container || !this.renderer) return;
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }

    /**
     * Animation frame loop
     */
    animate() {
        requestAnimationFrame(this.animate.bind(this));

        // Rotate Earth wireframe
        if (this.earthMesh) {
            this.earthMesh.rotation.y += 0.0015;
            this.earthMesh.rotation.x += 0.0004;
        }

        // Animate satellites sliding along elliptical paths
        this.satMeshes.forEach(sat => {
            const u = sat.userData;
            u.angle += u.speed;

            // Project coordinate vectors
            sat.position.x = u.radius * Math.cos(u.angle);
            sat.position.y = u.radius * Math.sin(u.angle) * Math.sin(u.tilt);
            sat.position.z = u.radius * Math.sin(u.angle) * Math.cos(u.tilt);

            // Align satellite rotation forward facing the direction of orbit velocity vector
            const nextAngle = u.angle + 0.01;
            const nextX = u.radius * Math.cos(nextAngle);
            const nextY = u.radius * Math.sin(nextAngle) * Math.sin(u.tilt);
            const nextZ = u.radius * Math.sin(nextAngle) * Math.cos(u.tilt);
            
            const direction = new THREE.Vector3(nextX - sat.position.x, nextY - sat.position.y, nextZ - sat.position.z).normalize();
            const up = sat.position.clone().normalize();
            
            const matrix = new THREE.Matrix4().lookAt(sat.position, sat.position.clone().add(direction), up);
            sat.quaternion.setFromRotationMatrix(matrix);
        });

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
