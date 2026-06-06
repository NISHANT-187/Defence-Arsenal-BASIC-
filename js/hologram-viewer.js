/**
 * DEFENCE ARSENAL - 3D HOLOGRAM WEAPON VIEWER
 * Procedurally generates 3D wireframe models for weapons (fighters, tanks, naval carriers).
 */

class WeaponHologramViewer {
    constructor() {
        this.container = document.getElementById('canvas3d-hologram');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        this.activeModelGroup = null;
        this.gridHelper = null;
        
        this.rotateSpeed = 0.008;
        this.wireframeMode = true;
        this.modelColor = 0x00D9FF; // Cyan hologram
        this.isActive = false;
    }

    /**
     * Start the WebGL viewport inside detail report overlay.
     */
    init() {
        if (!this.container) return;

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(40, this.container.clientWidth / this.container.clientHeight, 1, 1000);
        this.camera.position.set(40, 30, 50);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        // OrbitControls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxPolarAngle = Math.PI / 2 + 0.1; // don't go below ground grid

        // Ambient cyber lighting
        const ambient = new THREE.AmbientLight(0x0f2535, 1.0);
        this.scene.add(ambient);

        const light1 = new THREE.DirectionalLight(0x00D9FF, 1.5);
        light1.position.set(10, 20, 10);
        this.scene.add(light1);

        // Cyber Grid platform
        this.gridHelper = new THREE.GridHelper(60, 30, 0x00D9FF, 0x003344);
        this.gridHelper.position.y = -10;
        this.scene.add(this.gridHelper);

        // Radar circular diagnostic rings
        const ringGeom = new THREE.RingGeometry(18, 18.5, 32);
        ringGeom.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x00FF88, side: THREE.DoubleSide, transparent: true, opacity: 0.2 });
        const diagRing = new THREE.Mesh(ringGeom, ringMat);
        diagRing.position.y = -9.9;
        this.scene.add(diagRing);

        // Resize support
        window.addEventListener('resize', this.onWindowResize.bind(this));

        // Start animating
        this.isActive = true;
        this.animate();
        console.log("3D Hologram Weapon Viewer Initialized.");
    }

    /**
     * Toggles wireframe vs solid mesh representation on active model.
     */
    toggleWireframe() {
        this.wireframeMode = !this.wireframeMode;
        if (this.activeModelGroup) {
            this.activeModelGroup.traverse(child => {
                if (child.isMesh) {
                    child.material.wireframe = this.wireframeMode;
                }
            });
        }
        return this.wireframeMode;
    }

    /**
     * Toggles rotation speed.
     */
    toggleRotation(active) {
        this.rotateSpeed = active ? 0.008 : 0;
    }

    /**
     * Generates a procedural 3D model corresponding to the weapon database item.
     */
    loadWeaponModel(category, name) {
        if (!this.scene) {
            this.init();
        } else {
            this.start();
        }

        // Clear active model
        if (this.activeModelGroup) {
            this.scene.remove(this.activeModelGroup);
        }

        this.activeModelGroup = new THREE.Group();

        // Check weapon type (e.g. fighter jet, tank, ship) and assemble matching shapes
        const id = name.toLowerCase();
        
        if (category === 'airforce') {
            if (id.includes('bomber') || id.includes('b-2')) {
                this.buildProceduralBomber();
            } else if (id.includes('reaper') || id.includes('drone') || id.includes('uav')) {
                this.buildProceduralDrone();
            } else {
                this.buildProceduralFighter();
            }
        } else if (category === 'army') {
            if (id.includes('patriot') || id.includes('s-400') || id.includes('missile')) {
                this.buildProceduralMissileSystem();
            } else {
                this.buildProceduralTank();
            }
        } else if (category === 'navy') {
            if (id.includes('submarine') || id.includes('yasen')) {
                this.buildProceduralSubmarine();
            } else {
                this.buildProceduralCarrierShip();
            }
        } else {
            // Default shape if unmatched
            this.buildDefaultHoloBox();
        }

        // Apply grid material overrides
        this.activeModelGroup.traverse(child => {
            if (child.isMesh) {
                child.material = new THREE.MeshPhongMaterial({
                    color: this.modelColor,
                    wireframe: this.wireframeMode,
                    transparent: true,
                    opacity: 0.75,
                    shininess: 50,
                    side: THREE.DoubleSide
                });
            }
        });

        // Center model and raise above grid floor
        this.activeModelGroup.position.y = 0;
        this.scene.add(this.activeModelGroup);

        // Zoom camera out or in depending on scale
        this.camera.position.set(30, 22, 40);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    /* ==========================================================================
       PROCEDURAL ASSEMBLY MODULES
       ========================================================================== */

    /**
     * Assembles a jet fighter (e.g. F-35 / Rafale)
     */
    buildProceduralFighter() {
        // Fuselage
        const fuseGeom = new THREE.CylinderGeometry(1.5, 2.2, 24, 8);
        fuseGeom.rotateX(Math.PI / 2);
        const fuselage = new THREE.Mesh(fuseGeom);
        this.activeModelGroup.add(fuselage);

        // Nose Cone
        const noseGeom = new THREE.ConeGeometry(1.5, 6, 8);
        noseGeom.rotateX(Math.PI / 2);
        const nose = new THREE.Mesh(noseGeom);
        nose.position.z = 15;
        this.activeModelGroup.add(nose);

        // Wings
        const wingShape = new THREE.BufferGeometry();
        const vertices = new Float32Array([
            0, 0, 4,       // root back
            12, 0, -6,     // wing tip
            0, 0, -4,      // root front
            0, 0, 4,
            -12, 0, -6,
            0, 0, -4
        ]);
        wingShape.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        const wings = new THREE.Mesh(wingShape);
        this.activeModelGroup.add(wings);

        // Tail wings (Horizontal stabilizers)
        const tailShape = new THREE.BufferGeometry();
        const tailVerts = new Float32Array([
            0, 0, -8,
            5, 0, -11,
            0, 0, -11,
            0, 0, -8,
            -5, 0, -11,
            0, 0, -11
        ]);
        tailShape.setAttribute('position', new THREE.BufferAttribute(tailVerts, 3));
        const tailHoriz = new THREE.Mesh(tailShape);
        this.activeModelGroup.add(tailHoriz);

        // Vertical Stabilizer (Fin)
        const finGeom = new THREE.BoxGeometry(0.2, 5, 4);
        const fin = new THREE.Mesh(finGeom);
        fin.position.set(0, 3, -9);
        fin.rotation.x = -0.3; // swept back
        this.activeModelGroup.add(fin);
    }

    /**
     * Assembles a heavy combat tank (e.g. Abrams / Armata)
     */
    buildProceduralTank() {
        // Chassis Box
        const chasGeom = new THREE.BoxGeometry(12, 4, 20);
        const chassis = new THREE.Mesh(chasGeom);
        chassis.position.y = -2;
        this.activeModelGroup.add(chassis);

        // Treads Left & Right
        const treadL = new THREE.Mesh(new THREE.BoxGeometry(2, 3.5, 21));
        treadL.position.set(-7, -2, 0);
        const treadR = new THREE.Mesh(new THREE.BoxGeometry(2, 3.5, 21));
        treadR.position.set(7, -2, 0);
        this.activeModelGroup.add(treadL, treadR);

        // Turret Box
        const turGeom = new THREE.BoxGeometry(8, 2.8, 11);
        const turret = new THREE.Mesh(turGeom);
        turret.position.y = 1.4;
        this.activeModelGroup.add(turret);

        // Gun Barrel Cylinder
        const barrelGeom = new THREE.CylinderGeometry(0.5, 0.5, 14, 8);
        barrelGeom.rotateX(Math.PI / 2);
        const barrel = new THREE.Mesh(barrelGeom);
        barrel.position.set(0, 1.4, 11); // stick out front
        this.activeModelGroup.add(barrel);
    }

    /**
     * Assembles an aircraft carrier or destroyer hull (e.g. Ford Carrier)
     */
    buildProceduralCarrierShip() {
        // Hull base wedge
        const hullGeom = new THREE.CylinderGeometry(4, 9, 32, 4);
        hullGeom.rotateX(Math.PI / 2);
        hullGeom.scale(1.2, 0.6, 1.0); // flatten boat shape
        const hull = new THREE.Mesh(hullGeom);
        hull.position.y = -4;
        this.activeModelGroup.add(hull);

        // Bow cone
        const bowGeom = new THREE.ConeGeometry(5, 10, 4);
        bowGeom.rotateX(Math.PI / 2);
        bowGeom.scale(2, 0.7, 1);
        const bow = new THREE.Mesh(bowGeom);
        bow.position.set(0, -4, 21);
        this.activeModelGroup.add(bow);

        // Flat flight deck board
        const deckGeom = new THREE.BoxGeometry(14, 0.5, 48);
        const deck = new THREE.Mesh(deckGeom);
        deck.position.y = -0.5;
        this.activeModelGroup.add(deck);

        // Island structure (Bridge control tower)
        const islandGeom = new THREE.BoxGeometry(2, 6, 6);
        const island = new THREE.Mesh(islandGeom);
        island.position.set(5.5, 2.5, -6);
        this.activeModelGroup.add(island);

        // Mini radar mast
        const mastGeom = new THREE.CylinderGeometry(0.2, 0.4, 6, 6);
        const mast = new THREE.Mesh(mastGeom);
        mast.position.set(5.5, 7.5, -6);
        this.activeModelGroup.add(mast);
    }

    /**
     * Assembles a submarine shape
     */
    buildProceduralSubmarine() {
        // Fuselage cylindrical capsule
        const subGeom = new THREE.CylinderGeometry(3, 3, 26, 12);
        subGeom.rotateX(Math.PI / 2);
        const capsule = new THREE.Mesh(subGeom);
        capsule.position.y = -2;
        this.activeModelGroup.add(capsule);

        // Rounded caps
        const capF = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 12));
        capF.position.set(0, -2, 13);
        const capB = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 12));
        capB.position.set(0, -2, -13);
        this.activeModelGroup.add(capF, capB);

        // Sail (bridge tower)
        const sailGeom = new THREE.BoxGeometry(1.6, 5, 6);
        const sail = new THREE.Mesh(sailGeom);
        sail.position.set(0, 2, 4);
        this.activeModelGroup.add(sail);

        // Tail fins
        const finV = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7, 2));
        finV.position.set(0, -2, -12);
        const finH = new THREE.Mesh(new THREE.BoxGeometry(7, 0.3, 2));
        finH.position.set(0, -2, -12);
        this.activeModelGroup.add(finV, finH);
    }

    /**
     * Assembles a vertical strategic missile launch system (e.g. Patriot / S-400)
     */
    buildProceduralMissileSystem() {
        // Base flatbed platform
        const baseGeom = new THREE.BoxGeometry(8, 2, 16);
        const base = new THREE.Mesh(baseGeom);
        base.position.y = -6;
        this.activeModelGroup.add(base);

        // Launch canisters box group (tipped up slightly)
        const canGroup = new THREE.Group();
        canGroup.position.set(0, -4, -2);
        canGroup.rotation.x = -0.6; // tilted upward 35 degrees

        // 4 x launch tube cylinders
        for (let x = -2.2; x <= 2.2; x += 4.4) {
            for (let y = 0; y <= 3; y += 3) {
                const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 16, 6));
                tube.position.set(x, y, 0);
                tube.rotateX(Math.PI / 2);
                canGroup.add(tube);
            }
        }
        
        this.activeModelGroup.add(canGroup);
    }

    /**
     * Assembles a combat drone / UAV
     */
    buildProceduralDrone() {
        // Fuselage
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 14, 6));
        body.rotateX(Math.PI / 2);
        this.activeModelGroup.add(body);

        // Glider Wings
        const wing = new THREE.Mesh(new THREE.BoxGeometry(28, 0.2, 2.5));
        wing.position.set(0, 0, 1.5);
        this.activeModelGroup.add(wing);

        // V-Tail wings
        const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 1.2));
        tailL.position.set(0, 1.5, -6.5);
        tailL.rotation.z = 0.6;
        const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 1.2));
        tailR.position.set(0, 1.5, -6.5);
        tailR.rotation.z = -0.6;
        this.activeModelGroup.add(tailL, tailR);

        // Pusher propeller
        const prop = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 0.1));
        prop.position.set(0, 0, -7.2);
        prop.userData = { isProp: true }; // spin this mesh separately
        this.activeModelGroup.add(prop);
    }

    /**
     * Stealth flying wing bomber (e.g. B-2 Spirit)
     */
    buildProceduralBomber() {
        const shape = new THREE.BufferGeometry();
        // Construct B-2 flying wing chevron geometry vertices
        const verts = new Float32Array([
            0, 0.8, 6,     // nose apex
            22, 0.1, -8,   // right tip
            8, 0.1, -4,    // intermediate inner corner
            
            0, 0.8, 6,
            8, 0.1, -4,
            0, 0.4, -6,    // rear center indentation
            
            0, 0.8, 6,
            0, 0.4, -6,
            -8, 0.1, -4,
            
            0, 0.8, 6,
            -8, 0.1, -4,
            -22, 0.1, -8
        ]);
        shape.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        const wings = new THREE.Mesh(shape);
        this.activeModelGroup.add(wings);

        // Engine nacelle bumps
        const engL = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 6));
        engL.position.set(-3, 0.6, -1);
        const engR = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 6));
        engR.position.set(3, 0.6, -1);
        this.activeModelGroup.add(engL, engR);
    }

    /**
     * Fallback shape
     */
    buildDefaultHoloBox() {
        const geom = new THREE.IcosahedronGeometry(10, 1);
        const mesh = new THREE.Mesh(geom);
        this.activeModelGroup.add(mesh);
    }

    /**
     * Resize viewport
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
        if (!this.isActive) return;
        requestAnimationFrame(this.animate.bind(this));

        // Spin model if active rotation is toggled
        if (this.activeModelGroup) {
            this.activeModelGroup.rotation.y += this.rotateSpeed;

            // Spin propeller on drones
            this.activeModelGroup.children.forEach(child => {
                if (child.userData && child.userData.isProp) {
                    child.rotation.z += 0.4;
                }
            });
        }

        this.controls.update();
        if (this.renderer) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    start() {
        if (this.isActive) return;
        this.isActive = true;
        this.animate();
    }

    stop() {
        this.isActive = false;
    }
}

// Global single instance of hologram viewer
const HoloViewer = new WeaponHologramViewer();
