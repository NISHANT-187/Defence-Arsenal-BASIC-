/**
 * DEFENCE ARSENAL - MAIN COORDINATOR AND HASH ROUTER
 * Orchestrates views navigation, JSON fetching, global search, capability filters,
 * alliance layers, comparative charts, installations, and 2D/3D map synchronizations.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Database Cache
    let countriesDb = {};
    let assetsDb = [];
    let manufacturersDb = [];
    let alliancesDb = {};
    let basesDb = [];
    let rankingsDb = {};
    let geoJsonDb = null;
    let boundaryViewsDb = null;
    let cachedMiniMapPaths = '';
    let activeSelectedBase = null;

    // Stub for removed 3D Globe to prevent reference errors
    const globe = { scene: null };

    // Charts references
    let countryProfileRadarChart = null;
    let countryProfileLineChart = null;
    let weaponDetailRadarChart = null;
    let comparisonCenterChart = null;

    // State Variables
    let activeMapMode = '2d'; // '2d' or '3d'
    let isMuted = true;
    let selectedCompareType = 'country';
    let selectedCompareIds = [];

    // Map instances hooks
    // Note: Map2D and Globe are globally declared in js/map2d.js and js/globe.js
    // Custom Cursor tracking
    const customCursor = document.getElementById('tactical-cursor');
    const customCursorDot = document.getElementById('tactical-cursor-dot');
    
    document.addEventListener('mousemove', (e) => {
        if (customCursor && customCursorDot) {
            customCursor.style.left = `${e.clientX}px`;
            customCursor.style.top = `${e.clientY}px`;
            customCursorDot.style.left = `${e.clientX}px`;
            customCursorDot.style.top = `${e.clientY}px`;
        }
    });

    document.addEventListener('mouseleave', () => {
        if (customCursor && customCursorDot) {
            customCursor.classList.add('hidden');
            customCursorDot.classList.add('hidden');
        }
    });

    document.addEventListener('mouseenter', () => {
        if (customCursor && customCursorDot) {
            customCursor.classList.remove('hidden');
            customCursorDot.classList.remove('hidden');
        }
    });

    // Autoplay Audio trigger
    const soundToggleBtn = document.getElementById('sound-toggle-btn');
    soundToggleBtn.addEventListener('click', () => {
        isMuted = TacticalAudio.toggleMute();
        if (isMuted) {
            soundToggleBtn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i> MUTE';
            soundToggleBtn.classList.remove('active');
        } else {
            soundToggleBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i> ACTIVE';
            soundToggleBtn.classList.add('active');
            TacticalAudio.playClick();
        }
    });

    /* ==========================================================================
       BOOT SEQUENCE DIAGNOSTICS & DATA UPLINK
       ========================================================================== */
    const runDiagnosticsAndFetchData = async () => {
        const lines = document.querySelectorAll('.boot-line');
        const progress = document.querySelector('.boot-progress-bar');
        const percent = document.querySelector('.boot-percentage');

        // GSAP animate each diagnostic log line sequentially
        lines.forEach((line, idx) => {
            gsap.to(line, {
                opacity: 1,
                y: 0,
                duration: 0.2,
                delay: idx * 0.15,
                ease: "power1.out"
            });
        });

        // Load JSON databases in parallel
        try {
            const [countriesRes, assetsRes, manRes, allRes, basesRes, rankRes, geoRes, viewsRes] = await Promise.all([
                fetch('data/countries.json').then(r => r.json()),
                fetch('data/assets.json').then(r => r.json()),
                fetch('data/manufacturers.json').then(r => r.json()),
                fetch('data/alliances.json').then(r => r.json()),
                fetch('data/bases.json').then(r => r.json()),
                fetch('data/rankings.json').then(r => r.json()),
                fetch('data/world.geojson').then(r => r.json()),
                fetch('data/boundary_views.json').then(r => r.json())
            ]);

            countriesDb = countriesRes;
            assetsDb = assetsRes;
            manufacturersDb = manRes;
            alliancesDb = allRes;
            basesDb = basesRes;
            rankingsDb = rankRes;
            geoJsonDb = geoRes;
            boundaryViewsDb = viewsRes;

            console.log("Database fetch complete. All structures cached.");

            // Set dynamic last updated timestamp from dataset metadata
            const sysLastUpdate = document.getElementById('sys-last-update');
            if (sysLastUpdate && boundaryViewsDb && boundaryViewsDb.dataset_metadata) {
                const dateObj = new Date(boundaryViewsDb.dataset_metadata.lastUpdated);
                const options = { year: 'numeric', month: 'long', day: 'numeric' };
                sysLastUpdate.innerText = `LAST UPDATED: ${dateObj.toLocaleDateString(undefined, options).toUpperCase()}`;
            } else if (sysLastUpdate) {
                const now = new Date();
                const options = { year: 'numeric', month: 'long', day: 'numeric' };
                sysLastUpdate.innerText = `LAST UPDATED: ${now.toLocaleDateString(undefined, options).toUpperCase()}`;
            }

            // Populate news ticker from database records
            populateNewsTicker();
        } catch (err) {
            console.error("CRITICAL INTEL ACCESS ERROR: Databases failed to fetch.", err);
        }

        // Animate loading progress
        const progressObj = { val: 0 };
        gsap.to(progressObj, {
            val: 100,
            duration: 1.8,
            ease: "power2.inOut",
            onUpdate: () => {
                progress.style.width = `${progressObj.val}%`;
                percent.innerText = `${Math.floor(progressObj.val)}%`;
            },
            onComplete: () => {
                // Fade out boot overlay and reveal dashboard
                gsap.to('#boot-overlay', {
                    opacity: 0,
                    scale: 1.05,
                    duration: 0.4,
                    onComplete: () => {
                        document.getElementById('boot-overlay').classList.add('hidden');
                        document.getElementById('dashboard-wrapper').classList.remove('hidden');

                        // Initialize 2D and 3D maps
                        Map2D.init(geoJsonDb, basesDb, countriesDb, alliancesDb);
                        
                        // Setup routing triggers
                        initializeRouting();
                        initializeInterfaceControllers();
                        startSystemClock();
                    }
                });
            }
        });
    };

    runDiagnosticsAndFetchData();

    /* ==========================================================================
       SYSTEM CLOCK & TELEMETRY
       ========================================================================== */
    const startSystemClock = () => {
        const timeEl = document.getElementById('tele-time');
        if (timeEl) {
            setInterval(() => {
                const now = new Date();
                timeEl.innerText = now.toUTCString().replace("GMT", "UTC").split(" ").slice(4, 5)[0] + " UTC";
            }, 1000);
        }
    };

    const populateNewsTicker = () => {
        const tickerContainer = document.getElementById('live-bottom-ticker-content');
        if (!tickerContainer || !countriesDb) return;
        
        const tickerItems = [];
        const countriesList = Object.values(countriesDb);
        
        // 1. Rotate actual database information categories for all countries
        countriesList.forEach(c => {
            // Hardcoded showcase updates mapping to exact database metrics
            if (c.code === 'IND' || c.name === 'India') {
                tickerItems.push(`<span class="text-cyan">[INTEL]</span> <strong>India</strong>: 26 Rafale-M procurement planned`);
                tickerItems.push(`<span class="text-cyan">[INTEL]</span> <strong>India</strong>: 97 Tejas Mk1A fighters procurement active`);
            } else if (c.code === 'JPN' || c.name === 'Japan') {
                tickerItems.push(`<span class="text-green">[BUDGET]</span> <strong>Japan</strong>: Defense budget increased to ${c.budget}`);
            } else if (c.code === 'FRA' || c.name.includes('France') || c.name.includes('French')) {
                tickerItems.push(`<span class="text-orange">[FLEET]</span> <strong>France</strong>: New submarine program underway (Naval Group Scorpene)`);
            } else if (c.code === 'AUS' || c.name.includes('Australia')) {
                tickerItems.push(`<span class="text-red">[ALLIANCE]</span> <strong>Australia</strong>: AUKUS submarine initiative active`);
            } else {
                // For other countries, pull actual database procurements, budgets, and capabilities
                if (c.procurement && c.procurement.length > 0) {
                    c.procurement.forEach(p => {
                        const isGeneric = p.toLowerCase().includes('modernizing existing') || p.toLowerCase().includes('upgrading air');
                        if (!isGeneric) {
                            tickerItems.push(`<span class="text-cyan">[INTEL]</span> <strong>${c.name}</strong>: ${p} program active`);
                        }
                    });
                }
                
                // Active budgets updates
                if (c.rank <= 25) {
                    tickerItems.push(`<span class="text-green">[BUDGET]</span> <strong>${c.name}</strong>: Annual defense budget stands at ${c.budget} (Rank #${c.rank})`);
                }
                
                // Nuclear status capabilities
                if (c.nuclear === 'Yes' && c.nuclearCount > 0) {
                    tickerItems.push(`<span class="text-orange">[STRATEGIC]</span> <strong>${c.name}</strong>: Operational nuclear deterrent inventory includes ${c.nuclearCount} warheads`);
                }
            }
        });
        
        // Combine all items with a spacer
        const tickerText = tickerItems.join(' &nbsp;&nbsp;&nbsp;&nbsp;&bull;&nbsp;&nbsp;&nbsp;&nbsp; ');
        tickerContainer.innerHTML = `<div class="ticker-text-scroll">${tickerText}</div>`;
    };

    const applyBoundaryView = (view) => {
        if (!geoJsonDb || !boundaryViewsDb) return;
        
        const indFeat = geoJsonDb.features.find(f => f.properties.ISO_A3 === 'IND');
        const pakFeat = geoJsonDb.features.find(f => f.properties.ISO_A3 === 'PAK');
        const chnFeat = geoJsonDb.features.find(f => f.properties.ISO_A3 === 'CHN');
        
        if (indFeat && pakFeat && chnFeat) {
            const dbKey = view === 'india' ? 'india_official' : view;
            const data = boundaryViewsDb[dbKey];
            if (data) {
                indFeat.geometry.type = data.IND.type;
                indFeat.geometry.coordinates = data.IND.coordinates;
                
                pakFeat.geometry.type = data.PAK.type;
                pakFeat.geometry.coordinates = data.PAK.coordinates;
                
                chnFeat.geometry.type = data.CHN.type;
                chnFeat.geometry.coordinates = data.CHN.coordinates;
            }
        }
        
        // Sync setting to 2D Map
        if (typeof Map2D !== 'undefined') {
            Map2D.boundaryView = view;
        }
        
        // Clear cached mini-map paths so it's rebuilt on next draw
        cachedMiniMapPaths = '';
        
        // Redraw installations map
        drawInstallationsGridMiniMap(activeSelectedBase);
    };

    /* ==========================================================================
       HASH ROUTER & ROUTE VIEWS DIRECTORY
       ========================================================================== */
    const views = document.querySelectorAll('.dashboard-view');
    const navLinks = document.querySelectorAll('.nav-menu .nav-link');

    const initializeRouting = () => {
        window.addEventListener('hashchange', parseCurrentHashRoute);
        parseCurrentHashRoute(); // Initial routing parse
    };

    const parseCurrentHashRoute = () => {
        const hash = window.location.hash || '#dashboard';
        const parts = hash.split('/');
        const viewId = parts[0].replace('#', '');
        const slug = parts[1] || null;

        // Reset overlays and settings
        document.getElementById('weapon-detail-overlay').classList.add('hidden');
        resetMapHighlights();

        // Router view matching
        if (viewId === 'dashboard') {
            switchActiveTab('dashboard');
        } else if (viewId === 'countries') {
            switchActiveTab('countries');
            renderCountriesCatalog();
        } else if (viewId === 'country' && slug) {
            switchActiveTab('country-profile');
            loadCountryProfile(slug.toUpperCase());
        } else if (viewId === 'assets') {
            switchActiveTab('assets');
            renderAssetsCatalog();
        } else if (viewId === 'asset' && slug) {
            // Asset modal detail overlay triggers (keeps dashboard views active behind it)
            switchActiveTab('assets');
            renderAssetsCatalog();
            openAssetDetailOverlay(slug);
        } else if (viewId === 'manufacturers') {
            switchActiveTab('manufacturers');
            renderManufacturersCatalog();
        } else if (viewId === 'manufacturer' && slug) {
            switchActiveTab('manufacturer-profile');
            loadManufacturerProfile(slug);
        } else if (viewId === 'rankings') {
            switchActiveTab('rankings');
            loadRankingsLeaderboard();
        } else if (viewId === 'comparisons') {
            switchActiveTab('comparisons');
            loadComparisonCenter();
        } else if (viewId === 'installations') {
            switchActiveTab('installations');
            loadInstallationsViewer();
        } else if (viewId === 'about') {
            switchActiveTab('about');
        }
    };

    const switchActiveTab = (viewName) => {
        // Hide all views
        views.forEach(v => v.classList.remove('active'));
        
        // Show correct matching section
        const targetView = document.getElementById(`view-${viewName}`);
        if (targetView) {
            targetView.classList.add('active');
        }

        // Highlight correct nav item in sidebar
        navLinks.forEach(l => {
            const route = l.getAttribute('data-route');
            if (route === viewName || (viewName === 'country-profile' && route === 'countries') || (viewName === 'manufacturer-profile' && route === 'manufacturers')) {
                l.classList.add('active');
            } else {
                l.classList.remove('active');
            }
        });

        // Trigger map resizes if situation room loads
        if (viewName === 'dashboard') {
            if (activeMapMode === '3d') {
                if (!globe.scene) {
                    globe.init(geoJsonDb, basesDb);
                    globe.onCountryClickCallback = handleMapCountryClick;
                } else {
                    globe.onWindowResize();
                }
            } else {
                Map2D.resizeCanvas();
            }
        }

        // Scroll content back to top
        document.getElementById('content-container').scrollTop = 0;
        bindHoverTriggers();
    };

    const bindHoverTriggers = () => {
        const elements = document.querySelectorAll('button, a, select, input, .weapon-card, .base-scroll-card, .country-catalog-card');
        elements.forEach(el => {
            el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
            el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
        });
    };

    /* ==========================================================================
       MAP HIGHLIGHTS RESET ENGINE
       ========================================================================== */
    const resetMapHighlights = () => {
        if (Map2D.canvas) {
            Map2D.highlightedCountries = [];
            Map2D.allianceColorMap = {};
            Map2D.selectedCountryCode = null;
        }
        if (globe.scene) {
            globe.selectedCountryCode = null;
            globe.setHighlightedCountries([], {});
        }
    };

    /* ==========================================================================
       UNIFIED AUTOCOMPLETE GLOBAL SEARCH ENGINE
       ========================================================================== */
    const globalSearch = document.getElementById('global-search');
    const searchSuggestions = document.getElementById('search-suggestions');
    const sugCountries = document.querySelector('#sug-countries .group-items');
    const sugAssets = document.querySelector('#sug-assets .group-items');
    const sugManufacturers = document.querySelector('#sug-manufacturers .group-items');

    globalSearch.addEventListener('input', (e) => {
        const query = e.target.value.trim().toLowerCase();
        if (!query) {
            searchSuggestions.classList.add('hidden');
            return;
        }

        // Search Countries
        const matchesCountries = Object.keys(countriesDb).filter(code => {
            const c = countriesDb[code];
            return c.name.toLowerCase().includes(query) || code.toLowerCase().includes(query);
        }).slice(0, 4);

        // Search Assets
        const matchesAssets = assetsDb.filter(a => {
            return a.name.toLowerCase().includes(query) || a.role.toLowerCase().includes(query);
        }).slice(0, 4);

        // Search Manufacturers
        const matchesManufacturers = manufacturersDb.filter(m => {
            return m.name.toLowerCase().includes(query) || m.country.toLowerCase().includes(query);
        }).slice(0, 4);

        // Populate lists
        let hasResults = false;
        
        sugCountries.innerHTML = '';
        if (matchesCountries.length > 0) {
            hasResults = true;
            document.getElementById('sug-countries').classList.remove('hidden');
            matchesCountries.forEach(code => {
                const c = countriesDb[code];
                const item = document.createElement('div');
                item.className = 'sug-item font-mono';
                item.innerHTML = `<span>${c.name}</span><span class="sub-lbl">${code}</span>`;
                item.addEventListener('click', () => {
                    window.location.hash = `#country/${code.toLowerCase()}`;
                    searchSuggestions.classList.add('hidden');
                    globalSearch.value = '';
                });
                sugCountries.appendChild(item);
            });
        } else {
            document.getElementById('sug-countries').classList.add('hidden');
        }

        sugAssets.innerHTML = '';
        if (matchesAssets.length > 0) {
            hasResults = true;
            document.getElementById('sug-assets').classList.remove('hidden');
            matchesAssets.forEach(a => {
                const item = document.createElement('div');
                item.className = 'sug-item font-mono';
                item.innerHTML = `<span>${a.name}</span><span class="sub-lbl">${a.subcategory}</span>`;
                item.addEventListener('click', () => {
                    window.location.hash = `#asset/${a.id}`;
                    searchSuggestions.classList.add('hidden');
                    globalSearch.value = '';
                });
                sugAssets.appendChild(item);
            });
        } else {
            document.getElementById('sug-assets').classList.add('hidden');
        }

        sugManufacturers.innerHTML = '';
        if (matchesManufacturers.length > 0) {
            hasResults = true;
            document.getElementById('sug-manufacturers').classList.remove('hidden');
            matchesManufacturers.forEach(m => {
                const item = document.createElement('div');
                item.className = 'sug-item font-mono';
                item.innerHTML = `<span>${m.name}</span><span class="sub-lbl">${m.country}</span>`;
                item.addEventListener('click', () => {
                    window.location.hash = `#manufacturer/${m.id}`;
                    searchSuggestions.classList.add('hidden');
                    globalSearch.value = '';
                });
                sugManufacturers.appendChild(item);
            });
        } else {
            document.getElementById('sug-manufacturers').classList.add('hidden');
        }

        if (hasResults) {
            searchSuggestions.classList.remove('hidden');
        } else {
            searchSuggestions.classList.add('hidden');
        }

        bindHoverTriggers();
    });

    // Close autocomplete on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-command-center')) {
            searchSuggestions.classList.add('hidden');
        }
    });

    /* ==========================================================================
       TACTICAL CUSTOM CURSOR MODE CONTROLLER
       ========================================================================== */
    // Custom cursor starts enabled by default
    document.body.classList.add('custom-cursor-active');
    
    let isCustomCursor = true;
    const cursorToggleBtn = document.getElementById('cursor-toggle-btn');
    if (cursorToggleBtn) {
        cursorToggleBtn.addEventListener('click', () => {
            isCustomCursor = !isCustomCursor;
            if (isCustomCursor) {
                document.body.classList.add('custom-cursor-active');
                cursorToggleBtn.innerHTML = '<i class="fa-solid fa-arrow-pointer"></i> CURSOR: INTERACTIVE';
                cursorToggleBtn.classList.add('active');
            } else {
                document.body.classList.remove('custom-cursor-active');
                cursorToggleBtn.innerHTML = '<i class="fa-solid fa-arrow-pointer"></i> CURSOR: BASIC';
                cursorToggleBtn.classList.remove('active');
            }
            TacticalAudio.playClick();
        });
    }

    const syncMapSelections = () => {
        const code = window.location.hash.split('/')[1]?.toUpperCase();
        if (!code || !countriesDb[code]) return;
        
        // Find coordinates of target country center
        const feature = geoJsonDb.features.find(f => f.properties.ISO_A3 === code);
        if (feature) {
            let centerLat = 0, centerLon = 0;
            const geom = feature.geometry;
            
            // Simplified centroid finder (average coordinate loops)
            const coords = geom.type === 'Polygon' ? geom.coordinates[0] : geom.coordinates[0][0];
            coords.forEach(pt => {
                centerLon += pt[0];
                centerLat += pt[1];
            });
            centerLon /= coords.length;
            centerLat /= coords.length;

            if (activeMapMode === '3d' && globe.scene) {
                globe.setSelectedCountry(code);
                globe.rotateToCountry(centerLat, centerLon);
            } else if (activeMapMode === '2d' && Map2D.canvas) {
                Map2D.selectedCountryCode = code;
                Map2D.focusOnCoordinates(centerLat, centerLon);
            }
        }
    };

    const handleMapCountryClick = (name, code) => {
        window.location.hash = `#country/${code.toLowerCase()}`;
    };

    // Bind Map2D callbacks
    Map2D.onCountryClickCallback = handleMapCountryClick;
    const popup = document.getElementById('globe-popup');
    const popupType = document.getElementById('popup-type');
    const popupCoords = document.getElementById('popup-coords');
    const popupSector = document.getElementById('popup-sector');
    const popupIntel = document.getElementById('popup-intel');

    Map2D.onCountryHoverCallback = (name, code, x, y, isDisputed = false) => {
        if (!popup) return;
        if (!name) {
            popup.classList.add('hidden');
            return;
        }

        popup.classList.remove('hidden');
        popup.style.position = 'fixed';
        popup.style.left = `${x + 15}px`;
        popup.style.top = `${y + 15}px`;
        popup.style.zIndex = '9999';

        const titleEl = popup.querySelector('.popup-title');

        if (isDisputed) {
            if (titleEl) titleEl.innerText = "FRONT-LINE FRONTIER";
            popupType.innerText = "Disputed Region";
            popupCoords.innerText = "Kashmir / Ladakh Area";
            popupSector.innerText = name;
            popupIntel.innerText = "Boundary representation depends on selected view.";
        } else {
            if (titleEl) titleEl.innerText = "TERRITORIAL PROFILE";
            const country = countriesDb[code];
            popupType.innerText = "Sovereign State";
            popupCoords.innerText = code;
            popupSector.innerText = name;
            popupIntel.innerText = country ? `Rank #${country.rank} // Defense Capability Index: ${country.score}/100` : "Data Pending";
        }
    };

    /* ==========================================================================
       MAP LAYERS & CAPABILITY FILTERS
       ========================================================================== */
    const filters = [
        { id: 'filter-nuke', fn: c => c.nuclear === 'Yes' },
        { id: 'filter-carrier', fn: c => c.inventory.carriers > 0 },
        { id: 'filter-fifthgen', fn: c => c.inventory.fighters > 800 || ['USA', 'CHN', 'RUS'].includes(c.code) }, // Approx flag
        { id: 'filter-ssbn', fn: c => c.inventory.submarines > 45 || ['USA', 'RUS', 'CHN', 'FRA', 'GBR', 'IND'].includes(c.code) }, // SSBN Operators
        { id: 'filter-hypersonic', fn: c => ['RUS', 'CHN', 'USA', 'IND', 'PRK'].includes(c.code) } // Hypersonic status
    ];

    const initializeInterfaceControllers = () => {
        filters.forEach(f => {
            const checkbox = document.getElementById(f.id);
            if (checkbox) {
                checkbox.addEventListener('change', () => {
                    applyMapFilters();
                    TacticalAudio.playClick();
                });
            }
        });

        // Boundary selector listener
        const boundaryViewSelect = document.getElementById('boundary-view-select');
        if (boundaryViewSelect) {
            boundaryViewSelect.addEventListener('change', () => {
                const view = boundaryViewSelect.value;
                applyBoundaryView(view);
                TacticalAudio.playClick();
            });
        }

        // Alliance toggles
        document.querySelectorAll('.alliance-toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const alliance = btn.getAttribute('data-alliance');
                const isActive = btn.classList.toggle('active');
                
                // Clear other alliance buttons active states
                document.querySelectorAll('.alliance-toggle-btn').forEach(b => {
                    if (b !== btn) b.classList.remove('active');
                });

                if (isActive) {
                    applyAllianceLayer(alliance);
                } else {
                    resetMapHighlights();
                }
                
                TacticalAudio.playScan();
            });
        });
    };

    const applyMapFilters = () => {
        // Collect checked filters
        const activeFilters = filters.filter(f => document.getElementById(f.id).checked);
        if (activeFilters.length === 0) {
            resetMapHighlights();
            return;
        }

        // Filter country codes
        const matches = Object.keys(countriesDb).filter(code => {
            const c = countriesDb[code];
            c.code = code; // assign temporarily
            return activeFilters.every(f => f.fn(c));
        });

        // Highlight matches in green
        if (Map2D.canvas) Map2D.highlightedCountries = matches;
        if (globe.scene) globe.setHighlightedCountries(matches, {});
    };

    const applyAllianceLayer = (allianceId) => {
        resetMapHighlights();

        const members = alliancesDb[allianceId] || [];
        const allianceColors = {
            nato: 'rgba(0, 217, 255, 0.25)', // Cyan
            brics: 'rgba(255, 179, 71, 0.25)', // Orange
            csto: 'rgba(255, 61, 61, 0.25)', // Red
            quad: 'rgba(0, 255, 136, 0.25)', // Green
            aukus: 'rgba(0, 217, 255, 0.25)',
            asean: 'rgba(255, 179, 71, 0.25)'
        };
        const color = allianceColors[allianceId] || 'rgba(0, 217, 255, 0.2)';
        
        const map = {};
        members.forEach(m => map[m] = color);

        if (Map2D.canvas) {
            Map2D.highlightedCountries = members;
            Map2D.allianceColorMap = map;
        }
        if (globe.scene) {
            globe.setHighlightedCountries(members, map);
        }
    };

    /* ==========================================================================
       COUNTRIES CATALOG DIRECTORY RENDER
       ========================================================================== */
    const countriesListContainer = document.getElementById('countries-list-container');
    const countriesListSearch = document.getElementById('countries-list-search');
    
    let catalogFilterNukeOnly = false;
    let catalogFilterCarrierOnly = false;
    let catalogSearchQuery = '';

    const renderCountriesCatalog = () => {
        if (!countriesListContainer) return;
        countriesListContainer.innerHTML = '';

        const sorted = Object.keys(countriesDb).sort((a, b) => {
            return countriesDb[a].rank - countriesDb[b].rank;
        });

        const filtered = sorted.filter(code => {
            const c = countriesDb[code];
            const matchesSearch = c.name.toLowerCase().includes(catalogSearchQuery.toLowerCase()) || code.toLowerCase().includes(catalogSearchQuery.toLowerCase());
            const matchesNuke = !catalogFilterNukeOnly || c.nuclear === 'Yes';
            const matchesCarrier = !catalogFilterCarrierOnly || c.inventory.carriers > 0;
            return matchesSearch && matchesNuke && matchesCarrier;
        });

        filtered.forEach(code => {
            const c = countriesDb[code];
            const card = document.createElement('div');
            card.className = 'country-catalog-card font-mono';
            
            card.innerHTML = `
                <div class="country-cat-name text-cyan">${c.name}</div>
                <div class="country-cat-metric"><span>Rank:</span><span>#${c.rank}</span></div>
                <div class="country-cat-metric"><span>Budget:</span><span>${c.budget}</span></div>
                <div class="country-cat-metric"><span>Active Personnel:</span><span>${c.activePersonnel}</span></div>
                <div class="country-cat-metric"><span>Nuclear Status:</span><span class="${c.nuclear === 'Yes' ? 'text-red font-bold' : ''}">${c.nuclear}</span></div>
            `;
            
            card.addEventListener('click', () => {
                window.location.hash = `#country/${code.toLowerCase()}`;
            });

            countriesListContainer.appendChild(card);
        });

        bindHoverTriggers();
    };

    // Filter triggers
    countriesListSearch.addEventListener('input', (e) => {
        catalogSearchQuery = e.target.value;
        renderCountriesCatalog();
    });

    document.getElementById('filter-btn-nuke').addEventListener('click', (e) => {
        catalogFilterNukeOnly = !catalogFilterNukeOnly;
        e.target.classList.toggle('active');
        renderCountriesCatalog();
    });

    document.getElementById('filter-btn-carrier').addEventListener('click', (e) => {
        catalogFilterCarrierOnly = !catalogFilterCarrierOnly;
        e.target.classList.toggle('active');
        renderCountriesCatalog();
    });

    /* ==========================================================================
       DYNAMIC COUNTRY PROFILE LOADER
       ========================================================================== */
    const loadCountryProfile = (code) => {
        const country = countriesDb[code];
        const root = document.getElementById('country-profile-root');
        if (!country || !root) return;

        // Sync focus coordinates on Map
        syncMapSelections();

        // 1. Build Base layout structure
        root.innerHTML = `
            <div class="view-header">
                <h2><i class="fa-solid fa-flag text-cyan"></i> ${country.name.toUpperCase()} (INTEL PROFILE)</h2>
                <p class="text-muted">Geopolitical tactical intelligence dossier. Attributed source logs: SIPRI & IISS.</p>
            </div>

            <!-- Stats snapshot top card row -->
            <div class="country-stats-snapshot">
                <div class="hud-stat-card"><div class="hud-card-lbl">MILITARY RANK</div><div class="hud-card-val text-cyan">#${country.rank}</div></div>
                <div class="hud-stat-card"><div class="hud-card-lbl">DEFENSE BUDGET</div><div class="hud-card-val text-green">${country.budget}</div></div>
                <div class="hud-stat-card"><div class="hud-card-lbl">ACTIVE PERSONNEL</div><div class="hud-card-val">${country.activePersonnel}</div></div>
                <div class="hud-stat-card"><div class="hud-card-lbl">RESERVE PERSONNEL</div><div class="hud-card-val">${country.reservePersonnel}</div></div>
                <div class="hud-stat-card"><div class="hud-card-lbl">NUCLEAR STOCKPILE</div><div class="hud-card-val ${country.nuclear === 'Yes' ? 'text-red' : ''}">${country.nuclearCount}</div></div>
                <div class="hud-stat-card"><div class="hud-card-lbl cursor-help" title="Composite indicator derived from personnel, equipment, budget, strategic systems, and industrial capacity.">DEFENSE CAPABILITY INDEX <i class="fa-solid fa-circle-info text-cyan small"></i></div><div class="hud-stat-val text-orange">${country.score}/100</div></div>
            </div>

            <div class="country-profile-grid">
                
                <!-- Left Grid: Capability matrices and department inventories -->
                <div class="flex-col">
                    <!-- Military Scorecard panel -->
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-shield-halved text-cyan"></i> DEFENSE CAPABILITY PROFILE</div>
                        <div class="panel-body">
                            <div class="scorecard-visuals-grid">
                                <div class="scorecard-radar-container">
                                    <canvas id="countryProfileRadarChart"></canvas>
                                </div>
                                <div class="score-matric-list font-mono">
                                    <div class="score-matric-item"><span>Army Strength:</span><span>${country.scores.army}/100</span></div>
                                    <div class="score-matric-item"><span>Air Superiority:</span><span>${country.scores.air}/100</span></div>
                                    <div class="score-matric-item"><span>Naval Power:</span><span>${country.scores.navy}/100</span></div>
                                    <div class="score-matric-item"><span>Strategic Capacity:</span><span>${country.scores.strategic}/100</span></div>
                                    <div class="score-matric-item"><span>Industrial Index:</span><span>${country.scores.industrial}/100</span></div>
                                    <div class="score-matric-item cursor-help" title="Composite indicator derived from personnel, equipment, budget, strategic systems, and industrial capacity."><span>Defense Capability Index <i class="fa-solid fa-circle-info text-cyan small"></i>:</span><span class="text-orange">${country.score}/100</span></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Department Inventories Grid tabs -->
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-jet-fighter text-green"></i> ARSENAL INVENTORIES</div>
                        <div class="panel-body">
                            <div class="forces-tabs-panel" id="profile-forces-tabs">
                                <button class="force-tab-btn active" data-force="army"><i class="fa-solid fa-person-military-rifle"></i> ARMY</button>
                                <button class="force-tab-btn" data-force="airforce"><i class="fa-solid fa-plane-up"></i> AIR FORCE</button>
                                <button class="force-tab-btn" data-force="navy"><i class="fa-solid fa-ship"></i> NAVY</button>
                                <button class="force-tab-btn" data-force="strategic"><i class="fa-solid fa-radiation"></i> STRATEGIC</button>
                            </div>
                            
                            <div class="force-inventory-grid">
                                <div class="force-inventory-summary font-mono" id="force-inv-summary-box">
                                    <!-- Populated dynamically -->
                                </div>
                                <div class="force-weapons-list" id="force-weapons-list-box">
                                    <!-- Populated dynamically -->
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right Grid: OOB, Timelines, Procurements, Sources -->
                <div class="profile-sidebar-wrapper">
                    <!-- Order of Battle command list -->
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-circle-nodes text-orange"></i> DIRECTORY ORDER OF BATTLE</div>
                        <div class="panel-body font-mono oob-list-box">
                            <div class="oob-section">
                                <div class="oob-sec-lbl">ARMY COMMAND DIVISION</div>
                                <div class="oob-sec-val">${country.oob.army?.join(' // ') || 'Police / Security Directives'}</div>
                            </div>
                            <div class="oob-section">
                                <div class="oob-sec-lbl">AIR FORCE COMMAND DIVISION</div>
                                <div class="oob-sec-val">${country.oob.air?.join(' // ') || 'Border Patrol Air Wing'}</div>
                            </div>
                            <div class="oob-section">
                                <div class="oob-sec-lbl">NAVY FLEET DIRECTORY</div>
                                <div class="oob-sec-val">${country.oob.navy?.join(' // ') || 'Coastal Patrol Units'}</div>
                            </div>
                        </div>
                    </div>

                    <!-- Current Procurement orders -->
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-cart-shopping text-green"></i> PROCUREMENTS TRACKER (V1 ORDER BOOK)</div>
                        <div class="panel-body font-mono">
                            <ul class="specs-table small" id="profile-procurement-list" style="padding-left:14px">
                                <!-- Populated dynamically -->
                            </ul>
                        </div>
                    </div>

                    <!-- Historical Timeline Milestones -->
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-clock-rotate-left text-cyan"></i> NATIONAL MILITARY TIMELINE</div>
                        <div class="panel-body font-mono">
                            <div class="timeline-mini" id="profile-timeline-box">
                                <!-- Populated dynamically -->
                            </div>
                        </div>
                    </div>

                    <!-- Sources attributions credit -->
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-book-open text-muted"></i> CREDIBILITY SOURCE LOGS</div>
                        <div class="panel-body font-mono small text-muted">
                            <div id="profile-sources-box"></div>
                        </div>
                    </div>
                </div>

            </div>
        `;

        // 2. Draw country profile scorecard radar chart
        drawProfileRadarChart(country);

        // 3. Setup department force inventories tab click binders
        setupProfileForceInventoryTabs(country);

        // 4. Load timelines, procurements, and sources lists
        const procurementList = document.getElementById('profile-procurement-list');
        country.procurement.forEach(p => {
            procurementList.innerHTML += `<li class="mb-1 text-muted" style="list-style-type:square">${p}</li>`;
        });

        const timelineBox = document.getElementById('profile-timeline-box');
        country.timeline.forEach(t => {
            timelineBox.innerHTML += `
                <div class="mini-time-node">
                    <div class="mini-time-year text-cyan">${t.year}</div>
                    <div class="mini-time-text">${t.event}</div>
                </div>
            `;
        });

        const sourcesBox = document.getElementById('profile-sources-box');
        country.sources.forEach(src => {
            sourcesBox.innerHTML += `<div class="mb-1"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${src}</div>`;
        });

        // 5. Setup base count markers overlay
        const installationsCount = basesDb.filter(b => b.country === code).length;
        // Draw base counts or alert details

        bindHoverTriggers();
    };

    const drawProfileRadarChart = (country) => {
        const ctx = document.getElementById('countryProfileRadarChart').getContext('2d');
        if (countryProfileRadarChart) countryProfileRadarChart.destroy();

        countryProfileRadarChart = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Army', 'Air', 'Navy', 'Strategic', 'Industrial'],
                datasets: [{
                    label: 'National Index',
                    data: [country.scores.army, country.scores.air, country.scores.navy, country.scores.strategic, country.scores.industrial],
                    backgroundColor: 'rgba(0, 217, 255, 0.45)',
                    borderColor: 'rgba(0, 217, 255, 1)',
                    borderWidth: 2,
                    pointBackgroundColor: 'rgba(0, 217, 255, 1)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: { color: 'rgba(255,255,255,0.06)' },
                        grid: { color: 'rgba(255,255,255,0.06)' },
                        pointLabels: { color: '#aaa', font: { family: 'Orbitron', size: 8 } },
                        ticks: { display: false },
                        suggestedMin: 0,
                        suggestedMax: 100
                    }
                },
                plugins: { legend: { display: false } }
            }
        });
    };

    const setupProfileForceInventoryTabs = (country) => {
        const btns = document.querySelectorAll('#profile-forces-tabs .force-tab-btn');
        
        btns.forEach(btn => {
            btn.addEventListener('click', () => {
                btns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                const force = btn.getAttribute('data-force');
                renderForceInventoryDetails(country, force);
                TacticalAudio.playClick();
            });
        });

        // Trigger default force view load
        renderForceInventoryDetails(country, 'army');
    };

    const renderForceInventoryDetails = (country, forceId) => {
        const summaryBox = document.getElementById('force-inv-summary-box');
        const weaponsBox = document.getElementById('force-weapons-list-box');
        if (!summaryBox || !weaponsBox) return;

        summaryBox.innerHTML = '';
        weaponsBox.innerHTML = '';

        const inv = country.inventory;

        if (forceId === 'army') {
            summaryBox.innerHTML = `
                <div class="summary-row"><span>Main Tanks:</span><span>${inv.tanks ? inv.tanks.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Artillery Units:</span><span>${inv.artillery ? inv.artillery.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Rockets Launchers:</span><span>${inv.rockets ? inv.rockets.toLocaleString() : 'None'}</span></div>
            `;
        } else if (forceId === 'airforce') {
            summaryBox.innerHTML = `
                <div class="summary-row"><span>Combat Fighters:</span><span>${inv.fighters ? inv.fighters.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Transport Aviation:</span><span>${inv.transports ? inv.transports.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Rotary Helicopters:</span><span>${inv.helicopters ? inv.helicopters.toLocaleString() : 'None'}</span></div>
            `;
        } else if (forceId === 'navy') {
            summaryBox.innerHTML = `
                <div class="summary-row"><span>Aircraft Carriers:</span><span>${inv.carriers ? inv.carriers.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Fleet Destroyers:</span><span>${inv.destroyers ? inv.destroyers.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Attack Frigates:</span><span>${inv.frigates ? inv.frigates.toLocaleString() : 'None'}</span></div>
                <div class="summary-row"><span>Submarine Flotilla:</span><span>${inv.submarines ? inv.submarines.toLocaleString() : 'None'}</span></div>
            `;
        } else if (forceId === 'strategic') {
            const hasBallistic = ['USA', 'RUS', 'CHN', 'IND', 'FRA', 'GBR', 'PAK', 'PRK', 'ISR'].includes(country.code);
            summaryBox.innerHTML = `
                <div class="summary-row"><span>Ballistic Silos:</span><span>${hasBallistic ? 'Operational Array' : 'None'}</span></div>
                <div class="summary-row"><span>Cruising Missiles:</span><span>${hasBallistic ? 'Tactical Inventory' : 'None'}</span></div>
                <div class="summary-row"><span>Nuclear Capability:</span><span class="${country.nuclear==='Yes'?'text-red font-bold':''}">${country.nuclear}</span></div>
            `;
        }

        // List specific weapons operated by this country matching category
        const operatedWeapons = assetsDb.filter(w => w.category === forceId && w.operators.includes(country.code));

        if (operatedWeapons.length === 0) {
            weaponsBox.innerHTML = `<div class="font-mono text-muted small p-3">NO REGISTERED INVENTORY NODES FOR THIS DEPT IN THIS NATION.</div>`;
            return;
        }

        operatedWeapons.forEach(w => {
            const card = document.createElement('div');
            card.className = 'force-weapon-mini-card font-mono';
            card.innerHTML = `
                <span class="text-cyan">${w.name.split(' ').slice(-1)[0]}</span>
                <span class="text-muted small">${w.subcategory}</span>
            `;
            card.addEventListener('click', () => {
                window.location.hash = `#asset/${w.id}`;
            });
            weaponsBox.appendChild(card);
        });

        bindHoverTriggers();
    };

    /* ==========================================================================
       MILITARY ASSETS CATALOG DIRECTORY
       ========================================================================== */
    const assetsGridContainer = document.getElementById('assets-grid-container');
    const assetSearchInput = document.getElementById('asset-search-input');
    const assetCategoryTabs = document.querySelectorAll('#asset-category-tabs .filter-tab');
    
    let activeAssetCategory = 'all';
    let assetSearchQuery = '';
    let selectedCompareAssetIds = [];

    const renderAssetsCatalog = () => {
        if (!assetsGridContainer) return;
        assetsGridContainer.innerHTML = '';

        const filtered = assetsDb.filter(item => {
            const matchesCategory = activeAssetCategory === 'all' || item.category === activeAssetCategory;
            const matchesSearch = item.name.toLowerCase().includes(assetSearchQuery.toLowerCase()) ||
                                  item.country.toLowerCase().includes(assetSearchQuery.toLowerCase()) ||
                                  item.role.toLowerCase().includes(assetSearchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });

        if (filtered.length === 0) {
            assetsGridContainer.innerHTML = `
                <div class="col-span-full font-mono text-center text-muted p-5 border border-dashed border-steel-gray">
                    NO WEAPONS ENTRY MATCHES ACTIVE FILTERS SEARCH INDEX.
                </div>
            `;
            return;
        }

        filtered.forEach(item => {
            const card = document.createElement('div');
            card.className = 'weapon-card';
            const isCompared = selectedCompareAssetIds.includes(item.id);

            card.innerHTML = `
                <div class="weapon-img-wrapper">
                    <div class="weapon-card-category">${item.category.toUpperCase()}</div>
                    <div class="weapon-card-country font-mono"><i class="fa-solid fa-location-dot"></i> ${item.country.toUpperCase()}</div>
                    <div class="weapon-img-placeholder">
                        <i class="${item.category === 'airforce' ? 'fa-solid fa-plane-up' : item.category === 'army' ? 'fa-solid fa-person-military-rifle' : item.category === 'navy' ? 'fa-solid fa-ship' : 'fa-solid fa-radiation'}"></i>
                        <span class="font-mono small mt-2">${item.subcategory.toUpperCase()}</span>
                    </div>
                </div>
                <div class="weapon-card-content">
                    <div class="weapon-card-title">${item.name}</div>
                    <div class="weapon-mini-specs">
                        <div><span>Manufacturer:</span><span>${item.manufacturer}</span></div>
                        <div><span>Velocity:</span><span>${item.speed || 'Classified'}</span></div>
                        <div><span>Operation Range:</span><span>${item.range || 'Classified'}</span></div>
                        <div><span>Status:</span><span>${item.status}</span></div>
                    </div>
                    <div class="weapon-card-footer">
                        <label class="compare-checkbox-label">
                            <input type="checkbox" class="asset-compare-checkbox" data-id="${item.id}" ${isCompared ? 'checked' : ''}>
                            COMPARE
                        </label>
                        <button class="btn-intel-report" data-id="${item.id}">INTEL REPORT</button>
                    </div>
                </div>
            `;
            
            assetsGridContainer.appendChild(card);
        });

        // Binders
        document.querySelectorAll('.btn-intel-report').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                window.location.hash = `#asset/${id}`;
            });
        });

        document.querySelectorAll('.asset-compare-checkbox').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const id = cb.getAttribute('data-id');
                toggleAssetComparison(id, e.target.checked);
            });
        });

        bindHoverTriggers();
    };

    // Category Tabs click handles
    assetCategoryTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            assetCategoryTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeAssetCategory = tab.getAttribute('data-category');
            renderAssetsCatalog();
        });
    });

    assetSearchInput.addEventListener('input', (e) => {
        assetSearchQuery = e.target.value;
        renderAssetsCatalog();
    });

    /* ==========================================================================
       GLOBAL MILITARY ASSET LOCATOR (Operators map highlighting)
       ========================================================================== */
    const highlightOperatorsOnMap = (operators) => {
        resetMapHighlights();
        
        // Highlight operators lists in green color
        if (Map2D.canvas) {
            Map2D.highlightedCountries = operators;
        }
        if (globe.scene) {
            globe.setHighlightedCountries(operators, {});
        }
    };

    /* ==========================================================================
       ADVANCED WEAPON REPORT (Hologram overlay blueprint)
       ========================================================================== */
    const detailOverlay = document.getElementById('weapon-detail-overlay');
    const closeDetailOverlayBtn = document.getElementById('close-detail-overlay-btn');

    const openAssetDetailOverlay = (assetId) => {
        const item = assetsDb.find(w => w.id === assetId);
        if (!item) return;

        detailOverlay.classList.remove('hidden');

        // 1. Highlight operator countries on map (Global Asset Locator)
        highlightOperatorsOnMap(item.operators);

        // 2. Load 3D procedural wireframe blueprint
        HoloViewer.loadWeaponModel(item.category, item.name);

        // 3. Text data mapping
        document.getElementById('detail-category').innerText = `${item.category.toUpperCase()} // ${item.subcategory.toUpperCase()}`;
        document.getElementById('detail-name').innerText = item.name.toUpperCase();
        document.getElementById('detail-combat-history').innerText = item.combatHistory || "No direct operational combat footprints logs recorded. Placed under border surveillance standby alert.";

        // Specs table
        const specsTable = document.getElementById('detail-specs-table');
        specsTable.innerHTML = `
            <tr><td>Nation Origin</td><td>${item.country}</td></tr>
            <tr><td>Manufacturer</td><td>${item.manufacturer}</td></tr>
            <tr><td>Service Entry</td><td>${item.year}</td></tr>
            <tr><td>Active Status</td><td>${item.status}</td></tr>
            <tr><td>Max Velocity</td><td>${item.speed || 'Classified'}</td></tr>
            <tr><td>Strategic Range</td><td>${item.range || 'Classified'}</td></tr>
            <tr><td>Minimum Crew</td><td>${item.crew || 'Classified'}</td></tr>
            <tr><td>Main Combat Role</td><td>${item.role}</td></tr>
        `;

        if (item.specs) {
            for (const [key, value] of Object.entries(item.specs)) {
                specsTable.innerHTML += `<tr><td>${key}</td><td>${value}</td></tr>`;
            }
        }

        // Relationship Knowledge Graph listing
        const graphRoot = document.getElementById('detail-relation-graph');
        
        let opLinksHtml = '';
        item.operators.forEach(op => {
            opLinksHtml += `<a href="#country/${op.toLowerCase()}" class="graph-link">${op}</a> `;
        });

        let compLinksHtml = '';
        if (item.competitors) {
            item.competitors.forEach(compId => {
                const compAsset = assetsDb.find(w => w.id === compId);
                if (compAsset) {
                    compLinksHtml += `<a href="#asset/${compId}" class="graph-link">${compAsset.name.split(' ').slice(-1)[0]}</a> `;
                }
            });
        }

        const manData = manufacturersDb.find(m => m.name.toLowerCase().includes(item.manufacturer.toLowerCase()));
        const manufacturerLink = manData 
            ? `<a href="#manufacturer/${manData.id}" class="graph-link">${item.manufacturer}</a>` 
            : item.manufacturer;

        graphRoot.innerHTML = `
            <div class="graph-row"><span class="lbl">MANUFACTURER:</span><span class="val">${manufacturerLink}</span></div>
            <div class="graph-row"><span class="lbl">OPERATOR FORCES:</span><span class="val" style="text-align:right">${opLinksHtml}</span></div>
            <div class="graph-row"><span class="lbl">COMPETING ASSETS:</span><span class="val" style="text-align:right">${compLinksHtml || 'None'}</span></div>
        `;

        // Wireframe toggles
        const rotBtn = document.getElementById('holo-rotate-btn');
        const wireBtn = document.getElementById('holo-wireframe-btn');

        rotBtn.className = "btn btn-sm btn-outline active";
        wireBtn.className = "btn btn-sm btn-outline active";
        HoloViewer.rotateSpeed = 0.008;
        HoloViewer.wireframeMode = true;

        const newRotBtn = rotBtn.cloneNode(true);
        rotBtn.parentNode.replaceChild(newRotBtn, rotBtn);
        const newWireBtn = wireBtn.cloneNode(true);
        wireBtn.parentNode.replaceChild(newWireBtn, wireBtn);

        newRotBtn.addEventListener('click', () => {
            const active = newRotBtn.classList.toggle('active');
            HoloViewer.toggleRotation(active);
        });

        newWireBtn.addEventListener('click', () => {
            const wire = HoloViewer.toggleWireframe();
            if (wire) {
                newWireBtn.classList.add('active');
            } else {
                newWireBtn.classList.remove('active');
            }
        });

        TacticalAudio.playScan();
        bindHoverTriggers();
    };

    closeDetailOverlayBtn.addEventListener('click', () => {
        detailOverlay.classList.add('hidden');
        resetMapHighlights();
        HoloViewer.stop();
    });

    /* ==========================================================================
       WEAPON ASSETS COMPARE TRAY
       ========================================================================== */
    const compareAssetsTray = document.getElementById('compare-assets-tray');
    const compareAssetsTrayItems = document.getElementById('compare-assets-tray-items');
    const compareAssetsCountEl = document.getElementById('compare-assets-count');

    const toggleAssetComparison = (id, isChecked) => {
        if (isChecked) {
            if (selectedCompareAssetIds.length >= 4) {
                alert("Platform alert: Limit is 4 simultaneous assets.");
                renderAssetsCatalog();
                return;
            }
            if (!selectedCompareAssetIds.includes(id)) {
                selectedCompareAssetIds.push(id);
            }
        } else {
            selectedCompareAssetIds = selectedCompareAssetIds.filter(cid => cid !== id);
        }

        updateCompareAssetsTray();
    };

    const updateCompareAssetsTray = () => {
        compareAssetsCountEl.innerText = selectedCompareAssetIds.length;
        
        if (selectedCompareAssetIds.length > 0) {
            compareAssetsTray.classList.remove('hidden');
            compareAssetsTrayItems.innerHTML = '';

            selectedCompareAssetIds.forEach(id => {
                const item = assetsDb.find(a => a.id === id);
                if (item) {
                    const slot = document.createElement('div');
                    slot.className = 'tray-slot filled font-mono';
                    slot.innerHTML = `
                        <span>${item.name.split(' ').slice(-1)[0]}</span>
                        <button class="remove-slot-btn" data-id="${id}"><i class="fa-solid fa-xmark"></i></button>
                    `;
                    compareAssetsTrayItems.appendChild(slot);
                }
            });

            document.querySelectorAll('.remove-slot-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    toggleAssetComparison(id, false);
                    renderAssetsCatalog();
                });
            });
        } else {
            compareAssetsTray.classList.add('hidden');
        }

        bindHoverTriggers();
    };

    document.getElementById('clear-compare-assets-btn').addEventListener('click', () => {
        selectedCompareAssetIds = [];
        updateCompareAssetsTray();
        renderAssetsCatalog();
    });

    document.getElementById('execute-assets-compare-btn').addEventListener('click', () => {
        if (selectedCompareAssetIds.length < 2) {
            alert("Analysis Denied: Choose at least 2 assets.");
            return;
        }
        
        // Open comparison tab and pre-fill selections
        window.location.hash = '#comparisons';
        selectedCompareType = 'asset';
        selectedCompareIds = [...selectedCompareAssetIds];
    });

    document.getElementById('trigger-asset-compare-btn').addEventListener('click', () => {
        if (selectedCompareAssetIds.length < 2) {
            alert("Analysis Denied: Choose at least 2 assets.");
            return;
        }
        window.location.hash = '#comparisons';
        selectedCompareType = 'asset';
        selectedCompareIds = [...selectedCompareAssetIds];
    });

    /* ==========================================================================
       DEFENSE CONTRACTORS (MANUFACTURERS) CATALOG & PROFILE
       ========================================================================== */
    const manufacturersGrid = document.getElementById('manufacturers-grid-container');

    const renderManufacturersCatalog = () => {
        if (!manufacturersGrid) return;
        manufacturersGrid.innerHTML = '';

        manufacturersDb.forEach(m => {
            const card = document.createElement('div');
            card.className = 'contractor-card';

            let tagHtml = '';
            m.products.forEach(p => {
                tagHtml += `<span class="prod-tag font-mono">${p.toUpperCase()}</span>`;
            });

            card.innerHTML = `
                <div class="contractor-header">
                    <span class="contractor-name text-glow">${m.name}</span>
                    <span class="contractor-hq font-mono"><i class="fa-solid fa-map-pin"></i> ${m.country}</span>
                </div>
                <div class="contractor-details font-mono">
                    <div class="contractor-row"><span>HQ Location:</span><span>${m.hq}</span></div>
                    <div class="contractor-row"><span>Annual Revenue:</span><span class="text-green">${m.revenue}</span></div>
                </div>
                <div class="contractor-products-label font-mono">PRODUCTS CAPABILITIES:</div>
                <div class="contractor-products-tags">
                    ${tagHtml}
                </div>
                <div class="separator"></div>
                <div class="small text-muted font-mono" style="line-height:1.3">
                    <strong>R&D INTEL:</strong> ${m.capabilities}
                </div>
            `;

            card.addEventListener('click', () => {
                window.location.hash = `#manufacturer/${m.id}`;
            });

            manufacturersGrid.appendChild(card);
        });

        bindHoverTriggers();
    };

    const loadManufacturerProfile = (id) => {
        const root = document.getElementById('manufacturer-profile-root');
        const man = manufacturersDb.find(m => m.id === id);
        if (!root || !man) return;

        let weaponsHtml = '';
        man.associatedAssets.forEach(assetId => {
            const asset = assetsDb.find(a => a.id === assetId);
            if (asset) {
                weaponsHtml += `
                    <div class="force-weapon-mini-card font-mono" style="cursor:pointer">
                        <span class="text-cyan">${asset.name}</span>
                        <span class="text-muted small">${asset.subcategory}</span>
                    </div>
                `;
            }
        });

        let listItemsHtml = '';
        man.products.forEach(p => {
            listItemsHtml += `<li class="mb-1 text-muted" style="list-style-type:square">${p}</li>`;
        });

        root.innerHTML = `
            <div class="view-header">
                <h2><i class="fa-solid fa-industry text-cyan"></i> DEFENSE CONTRACTOR: ${man.name.toUpperCase()}</h2>
                <p class="text-muted">Corporate research files and global weapon registries. Origin nation: ${man.country}.</p>
            </div>

            <div class="country-profile-grid">
                <div class="flex-col">
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-circle-info text-cyan"></i> CORPORATE OVERVIEW</div>
                        <div class="panel-body font-mono">
                            <div class="profile-stats-grid">
                                <div class="profile-stat-item"><span class="lbl">HQ LOCATION:</span><span class="val">${man.hq}</span></div>
                                <div class="profile-stat-item"><span class="lbl">ANNUAL REVENUE:</span><span class="val text-green">${man.revenue}</span></div>
                                <div class="profile-stat-item"><span class="lbl">CORE R&D CAPABILITIES:</span><span class="val text-muted small" style="text-align:right; max-width:60%">${man.capabilities}</span></div>
                            </div>
                        </div>
                    </div>

                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-jet-fighter text-green"></i> REGISTERED DEFENSE INVENTORIES</div>
                        <div class="panel-body">
                            <div class="force-weapons-list" id="man-weapons-root" style="max-height:300px">
                                ${weaponsHtml || '<div class="font-mono text-muted small">No direct inventory assets currently linked.</div>'}
                            </div>
                        </div>
                    </div>
                </div>

                <div class="profile-sidebar-wrapper">
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-list text-orange"></i> DIRECTORY PRODUCT LISTING</div>
                        <div class="panel-body font-mono">
                            <ul class="specs-table small" style="padding-left:14px">
                                ${listItemsHtml}
                            </ul>
                        </div>
                    </div>
                    
                    <div class="glass-panel">
                        <div class="panel-header"><i class="fa-solid fa-globe text-cyan"></i> OPERATIONAL CLIENT COUNTRIES</div>
                        <div class="panel-body font-mono small text-muted">
                            <div class="flex-wrap" style="gap:8px; display:flex">
                                ${man.countriesServed.map(c => `<span class="prod-tag">${c}</span>`).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Bind clicks on weapons cards inside contractor profile
        document.querySelectorAll('#man-weapons-root .force-weapon-mini-card').forEach((card, idx) => {
            card.addEventListener('click', () => {
                const assetId = man.associatedAssets[idx];
                window.location.hash = `#asset/${assetId}`;
            });
        });

        bindHoverTriggers();
    };

    /* ==========================================================================
       GLOBAL RANKINGS (LEADERBOARDS) LOAD
       ========================================================================== */
    const rankingsMetricSelect = document.getElementById('rankings-metric-select');
    const rankingsTableBody = document.getElementById('rankings-table-body');

    const loadRankingsLeaderboard = () => {
        if (!rankingsMetricSelect || !rankingsTableBody) return;

        const metric = rankingsMetricSelect.value;
        const indexList = rankingsDb[metric] || [];

        rankingsTableBody.innerHTML = '';

        indexList.forEach((code, idx) => {
            const country = countriesDb[code];
            if (!country) return;

            let displayVal = '';
            if (metric === 'firepower') {
                displayVal = `Capability Index: ${country.score}/100`;
            } else if (metric === 'budget') {
                displayVal = country.budget;
            } else if (metric === 'personnel') {
                displayVal = country.activePersonnel;
            } else if (metric === 'airpower') {
                displayVal = `${country.inventory.fighters + country.inventory.transports + country.inventory.helicopters} Airframes`;
            } else if (metric === 'navalpower') {
                displayVal = `${country.inventory.carriers + country.inventory.destroyers + country.inventory.frigates + country.inventory.submarines} Vessels`;
            } else if (metric === 'strategic') {
                displayVal = `Rating Index: ${country.scores.strategic}/100`;
            } else if (metric === 'nuclear') {
                displayVal = `${country.nuclearCount} Active Warheads`;
            } else if (metric === 'industrial') {
                displayVal = `Score Index: ${country.scores.industrial}/100`;
            }

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>#${idx + 1}</strong></td>
                <td><span class="text-cyan" style="cursor:pointer">${country.name}</span></td>
                <td><strong>${displayVal}</strong></td>
            `;

            // Click row to navigate
            row.querySelector('.text-cyan').addEventListener('click', () => {
                window.location.hash = `#country/${code.toLowerCase()}`;
            });

            rankingsTableBody.appendChild(row);
        });

        // Trigger slide in animation
        gsap.from('#rankings-table tbody tr', {
            opacity: 0,
            x: -20,
            stagger: 0.04,
            duration: 0.3,
            ease: "power1.out"
        });

        bindHoverTriggers();
    };

    rankingsMetricSelect.addEventListener('change', () => {
        loadRankingsLeaderboard();
        TacticalAudio.playClick();
    });

    /* ==========================================================================
       GLOBAL COMPARISON CENTER
       ========================================================================== */
    const compareTypeBtns = document.querySelectorAll('.compare-type-btn');
    const compareInputsWrapper = document.getElementById('compare-selection-inputs');
    const compareResultsRoot = document.getElementById('compare-results-root');
    const compareCenterTable = document.getElementById('comparison-center-table');

    const loadComparisonCenter = () => {
        renderComparisonSelectors();
    };

    // Category button clicks
    compareTypeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            compareTypeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            selectedCompareType = btn.getAttribute('data-compare-type');
            selectedCompareIds = [];
            compareResultsRoot.classList.add('hidden');
            
            renderComparisonSelectors();
            TacticalAudio.playClick();
        });
    });

    const renderComparisonSelectors = () => {
        compareInputsWrapper.innerHTML = '';

        // Generate 4 selection selectors dropdowns
        for (let i = 0; i < 4; i++) {
            const container = document.createElement('div');
            container.className = 'flex-col flex-grow';
            container.innerHTML = `
                <label class="small text-muted font-mono">ENTITY SELECTOR #${i + 1}:</label>
                <select class="hud-select-control comparison-item-select" data-index="${i}">
                    <option value="">-- NO SELECTION --</option>
                </select>
            `;
            compareInputsWrapper.appendChild(container);
        }

        const selects = document.querySelectorAll('.comparison-item-select');

        // Populate options based on active comparison category type
        selects.forEach((select, idx) => {
            if (selectedCompareType === 'country') {
                Object.keys(countriesDb).forEach(code => {
                    const c = countriesDb[code];
                    const opt = document.createElement('option');
                    opt.value = code;
                    opt.innerText = `${c.name} (${code})`;
                    select.appendChild(opt);
                });
            } else if (selectedCompareType === 'asset') {
                assetsDb.forEach(a => {
                    const opt = document.createElement('option');
                    opt.value = a.id;
                    opt.innerText = `${a.name} (${a.country})`;
                    select.appendChild(opt);
                });
            } else if (selectedCompareType === 'manufacturer') {
                manufacturersDb.forEach(m => {
                    const opt = document.createElement('option');
                    opt.value = m.id;
                    opt.innerText = `${m.name} (${m.country})`;
                    select.appendChild(opt);
                });
            }

            // Sync with preloaded compared IDs (if redirected from catalog tray)
            if (selectedCompareIds[idx]) {
                select.value = selectedCompareIds[idx];
            }

            select.addEventListener('change', () => {
                TacticalAudio.playClick();
            });
        });

        // If preloaded IDs exist, run automatically
        if (selectedCompareIds.length >= 2) {
            runComparisonAnalysis();
        }

        bindHoverTriggers();
    };

    document.getElementById('trigger-run-comparison').addEventListener('click', () => {
        // Collect checked IDs
        selectedCompareIds = [];
        document.querySelectorAll('.comparison-item-select').forEach(select => {
            if (select.value) {
                selectedCompareIds.push(select.value);
            }
        });

        if (selectedCompareIds.length < 2) {
            alert("Analysis Denied: Choose at least 2 entities.");
            return;
        }

        runComparisonAnalysis();
    });

    const runComparisonAnalysis = () => {
        compareResultsRoot.classList.remove('hidden');
        compareCenterTable.innerHTML = '';

        if (selectedCompareType === 'country') {
            executeCountryComparison();
        } else if (selectedCompareType === 'asset') {
            executeAssetComparison();
        } else if (selectedCompareType === 'manufacturer') {
            executeManufacturerComparison();
        }

        TacticalAudio.playScan();
    };

    const executeCountryComparison = () => {
        const entities = selectedCompareIds.map(code => countriesDb[code]);

        // Headers
        let headerRow = '<tr><th>COUNTRY METRICS</th>';
        entities.forEach(e => {
            headerRow += `<th>${e.name.toUpperCase()}</th>`;
        });
        headerRow += '</tr>';
        compareCenterTable.innerHTML += headerRow;

        // Rows
        const rows = [
            { label: "Military Rank", fn: c => `#${c.rank}` },
            { label: "Defense Budget", fn: c => c.budget },
            { label: "Active Personnel", fn: c => c.activePersonnel },
            { label: "Reserve Forces", fn: c => c.reservePersonnel },
            { label: "Nuclear Status", fn: c => c.nuclear },
            { label: "Tanks Fleet", fn: c => c.inventory.tanks.toLocaleString() },
            { label: "Fighters Fleet", fn: c => c.inventory.fighters.toLocaleString() },
            { label: "Submarines Fleet", fn: c => c.inventory.submarines.toLocaleString() },
            { label: "Defense Capability Index", fn: c => `${c.score}/100` }
        ];

        rows.forEach(r => {
            let row = `<tr><td><strong>${r.label}</strong></td>`;
            entities.forEach(e => {
                row += `<td>${r.fn(e)}</td>`;
            });
            row += '</tr>';
            compareCenterTable.innerHTML += row;
        });

        // Setup Radar capability comparison chart
        const ctx = document.getElementById('comparisonCenterChart').getContext('2d');
        if (comparisonCenterChart) comparisonCenterChart.destroy();

        const colorPalette = ['rgba(0, 217, 255, 0.4)', 'rgba(0, 255, 136, 0.4)', 'rgba(255, 179, 71, 0.4)', 'rgba(255, 61, 61, 0.4)'];
        const borderPalette = ['#00D9FF', '#00FF88', '#FFB347', '#FF3D3D'];

        const datasets = entities.map((c, idx) => {
            return {
                label: c.name.split(' ').slice(-1)[0],
                data: [c.scores.army, c.scores.air, c.scores.navy, c.scores.strategic, c.scores.industrial],
                backgroundColor: colorPalette[idx],
                borderColor: borderPalette[idx],
                borderWidth: 2,
                pointBackgroundColor: borderPalette[idx]
            };
        });

        comparisonCenterChart = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Army', 'Air', 'Navy', 'Strategic', 'Industrial'],
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: { color: 'rgba(255,255,255,0.06)' },
                        grid: { color: 'rgba(255,255,255,0.06)' },
                        pointLabels: { color: '#aaa', font: { family: 'Orbitron', size: 9 } },
                        ticks: { display: false },
                        suggestedMin: 0,
                        suggestedMax: 100
                    }
                },
                plugins: {
                    legend: { labels: { color: '#fff', font: { family: 'Share Tech Mono' } } }
                }
            }
        });
    };

    const executeAssetComparison = () => {
        const entities = selectedCompareIds.map(id => assetsDb.find(a => a.id === id));

        // Headers
        let headerRow = '<tr><th>ASSET PARAMETER</th>';
        entities.forEach(e => {
            headerRow += `<th>${e.name.toUpperCase()}</th>`;
        });
        headerRow += '</tr>';
        compareCenterTable.innerHTML += headerRow;

        // Rows
        const rows = [
            { label: "Origin Country", fn: a => a.country },
            { label: "Manufacturer", fn: a => a.manufacturer },
            { label: "Department Force", fn: a => a.category.toUpperCase() },
            { label: "Subclass Role", fn: a => a.subcategory },
            { label: "Max Velocity", fn: a => a.speed || 'Classified' },
            { label: "Combat Range", fn: a => a.range || 'Classified' },
            { label: "Induction Year", fn: a => a.year },
            { label: "Ready Status", fn: a => a.status }
        ];

        rows.forEach(r => {
            let row = `<tr><td><strong>${r.label}</strong></td>`;
            entities.forEach(e => {
                row += `<td>${r.fn(e)}</td>`;
            });
            row += '</tr>';
            compareCenterTable.innerHTML += row;
        });

        // Asset bar stats comparison
        const ctx = document.getElementById('comparisonCenterChart').getContext('2d');
        if (comparisonCenterChart) comparisonCenterChart.destroy();

        // Convert speeds to estimated numeric value to render comparison bar chart
        const parseSpeed = (speedStr) => {
            if (speedStr.includes('Mach')) {
                return parseFloat(speedStr.split(' ')[1] || speedStr.replace('Mach ', '')) * 1225; // in km/h
            }
            return parseFloat(speedStr.replace(/[^0-9]/g, '')) || 500;
        };

        const speeds = entities.map(e => parseSpeed(e.speed || ''));

        comparisonCenterChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: entities.map(e => e.name.split(' ').slice(-1)[0]),
                datasets: [{
                    label: 'Velocity Comparison (km/h)',
                    data: speeds,
                    backgroundColor: 'rgba(0, 217, 255, 0.45)',
                    borderColor: '#00D9FF',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: '#aaa', font: { family: 'Share Tech Mono' } } },
                    y: { ticks: { color: '#aaa', font: { family: 'Share Tech Mono' } } }
                },
                plugins: { legend: { display: false } }
            }
        });
    };

    const executeManufacturerComparison = () => {
        const entities = selectedCompareIds.map(id => manufacturersDb.find(m => m.id === id));

        // Headers
        let headerRow = '<tr><th>CONTRACTOR METRICS</th>';
        entities.forEach(e => {
            headerRow += `<th>${e.name.toUpperCase()}</th>`;
        });
        headerRow += '</tr>';
        compareCenterTable.innerHTML += headerRow;

        // Rows
        const rows = [
            { label: "Home Country", fn: m => m.country },
            { label: "Headquarters", fn: m => m.hq },
            { label: "Annual Revenue", fn: m => m.revenue },
            { label: "Capabilities", fn: m => m.capabilities },
            { label: "Product count", fn: m => m.products.length }
        ];

        rows.forEach(r => {
            let row = `<tr><td><strong>${r.label}</strong></td>`;
            entities.forEach(e => {
                row += `<td>${r.fn(e)}</td>`;
            });
            row += '</tr>';
            compareCenterTable.innerHTML += row;
        });

        // Revenue bar comparison
        const ctx = document.getElementById('comparisonCenterChart').getContext('2d');
        if (comparisonCenterChart) comparisonCenterChart.destroy();

        const revenues = entities.map(e => parseFloat(e.revenue.replace(/[^0-9.]/g, '')) || 0);

        comparisonCenterChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: entities.map(e => e.name),
                datasets: [{
                    label: 'Revenues (Billions USD)',
                    data: revenues,
                    backgroundColor: 'rgba(0, 255, 136, 0.45)',
                    borderColor: '#00FF88',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: '#aaa', font: { family: 'Share Tech Mono' } } },
                    y: { ticks: { color: '#aaa', font: { family: 'Share Tech Mono' } } }
                },
                plugins: { legend: { display: false } }
            }
        });
    };

    /* ==========================================================================
       MILITARY INSTALLATIONS VIEWER
       ========================================================================== */
    const basesScrollerContainer = document.getElementById('bases-scroller-container');
    const basesFilterSelect = document.getElementById('bases-filter-select');
    
    let activeBasesFilter = 'all';

    const getMiniMapPaths = () => {
        if (cachedMiniMapPaths) return cachedMiniMapPaths;
        if (!geoJsonDb || !geoJsonDb.features) return '';
        let paths = '';
        geoJsonDb.features.forEach(feature => {
            const geom = feature.geometry;
            if (!geom) return;
            let pathData = '';
            if (geom.type === "Polygon") {
                geom.coordinates.forEach(ring => {
                    let subPath = '';
                    ring.forEach((coords, idx) => {
                        const x = (coords[0] + 180) * 1.5;
                        const y = (90 - coords[1]) * 1.5;
                        subPath += `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                    });
                    subPath += 'Z';
                    pathData += subPath;
                });
            } else if (geom.type === "MultiPolygon") {
                geom.coordinates.forEach(polygon => {
                    polygon.forEach(ring => {
                        let subPath = '';
                        ring.forEach((coords, idx) => {
                            const x = (coords[0] + 180) * 1.5;
                            const y = (90 - coords[1]) * 1.5;
                            subPath += `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                        });
                        subPath += 'Z';
                        pathData += subPath;
                    });
                });
            }
            if (pathData) {
                paths += `<path d="${pathData}" fill="#111111" stroke="rgba(0, 217, 255, 0.08)" stroke-width="0.5" />`;
            }
        });
        cachedMiniMapPaths = paths;
        return cachedMiniMapPaths;
    };

    const loadInstallationsViewer = () => {
        if (!basesScrollerContainer) return;
        basesScrollerContainer.innerHTML = '';

        const filtered = basesDb.filter(b => activeBasesFilter === 'all' || b.type === activeBasesFilter);

        filtered.forEach((base, idx) => {
            const card = document.createElement('div');
            card.className = 'base-scroll-card font-mono';
            
            let icon = 'fa-plane-up';
            if (base.type === 'naval') icon = 'fa-ship';
            if (base.type === 'strategic') icon = 'fa-radiation';
            if (base.type === 'spaceport') icon = 'fa-satellite';
            if (base.type === 'command') icon = 'fa-shield-halved';

            card.innerHTML = `
                <div class="base-card-name"><i class="fa-solid ${icon} text-cyan"></i> ${base.name}</div>
                <div class="base-card-country">${base.country} // Sector: ${base.lat}° N, ${base.lon}° W</div>
            `;

            card.addEventListener('click', () => {
                document.querySelectorAll('.base-scroll-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                
                // Set active selected base reference
                activeSelectedBase = base;

                // Update installations map highlight
                drawInstallationsGridMiniMap(base);
                
                // Update installations telemetry with coordinates and detailed description
                const telemetry = document.querySelector('.installations-telemetry');
                if (telemetry) {
                    const latStr = `${Math.abs(base.lat).toFixed(4)}° ${base.lat >= 0 ? 'N' : 'S'}`;
                    const lonStr = `${Math.abs(base.lon).toFixed(4)}° ${base.lon >= 0 ? 'E' : 'W'}`;
                    telemetry.innerHTML = `
                        <div style="font-size: 13px; color: #00D9FF; text-shadow: 0 0 8px rgba(0,217,255,0.5); font-weight: bold; margin-bottom: 4px;">TARGET LOCKED: ${base.name.toUpperCase()}</div>
                        <div>COUNTRY: ${base.country.toUpperCase()} // COORDINATES: ${latStr}, ${lonStr}</div>
                        <div style="color: rgba(255, 255, 255, 0.7); margin-top: 6px; font-size: 10px; line-height: 1.4;">DESCRIPTION: ${base.desc}</div>
                    `;
                }
                
                TacticalAudio.playClick();
            });

            basesScrollerContainer.appendChild(card);
        });

        // Set dimensions for SVG container
        const container = document.getElementById('installations-map-container');
        if (container) {
            container.style.width = '100%';
            container.style.height = '100%';
            
            // Bind map pin click interaction listener once
            if (!container.dataset.listenerBound) {
                container.addEventListener('click', (e) => {
                    const pin = e.target.closest('.installations-pin');
                    if (pin) {
                        const name = pin.getAttribute('data-base-name');
                        const base = basesDb.find(b => b.name === name);
                        if (base) {
                            const cards = document.querySelectorAll('.base-scroll-card');
                            for (const card of cards) {
                                if (card.textContent.includes(base.name)) {
                                    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                                    card.click();
                                    break;
                                }
                            }
                        }
                    }
                });
                container.dataset.listenerBound = 'true';
            }
        }

        // Plot focused segment Map canvas
        activeSelectedBase = null;
        drawInstallationsGridMiniMap(null);
        bindHoverTriggers();
    };

    const drawInstallationsGridMiniMap = (selectedBase = null) => {
        const container = document.getElementById('installations-map-container');
        if (!container) return;
        container.innerHTML = '';

        // Get outline paths
        const countryPaths = getMiniMapPaths();

        // Generate base dots
        let dots = '';
        const activeBases = basesDb.filter(b => activeBasesFilter === 'all' || b.type === activeBasesFilter);

        activeBases.forEach(b => {
            const x = (b.lon + 180) * 1.5;
            const y = (90 - b.lat) * 1.5;
            let color = '#00D9FF';
            if (b.type === 'naval') color = '#00FF88';
            if (b.type === 'strategic') color = '#FF3D3D';
            if (b.type === 'spaceport') color = '#FFB347';
            if (b.type === 'command') color = '#FF00EA';

            const isSelected = selectedBase && selectedBase.name === b.name;
            const radius = isSelected ? 4.5 : 3;
            const ringRadius = isSelected ? 10 : 6.5;
            const opacity = isSelected ? 1.0 : 0.6;
            const ringOpacity = isSelected ? 0.8 : 0.3;

            dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius}" fill="${color}" opacity="${opacity}" class="installations-pin" data-base-name="${b.name}" style="cursor:pointer;" />`;
            dots += `
                <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${ringRadius}" stroke="${color}" stroke-width="${isSelected ? 1 : 0.5}" fill="none" opacity="${ringOpacity}">
                    <animate attributeName="r" values="${ringRadius-2};${ringRadius+4};${ringRadius-2}" dur="3s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="${ringOpacity};0.1;${ringOpacity}" dur="3s" repeatCount="indefinite" />
                </circle>
            `;
        });

        // Add special targeting crosshair for selected base
        let crosshair = '';
        if (selectedBase) {
            const sx = (selectedBase.lon + 180) * 1.5;
            const sy = (90 - selectedBase.lat) * 1.5;
            let targetColor = '#00D9FF';
            if (selectedBase.type === 'naval') targetColor = '#00FF88';
            if (selectedBase.type === 'strategic') targetColor = '#FF3D3D';
            if (selectedBase.type === 'spaceport') targetColor = '#FFB347';
            if (selectedBase.type === 'command') targetColor = '#FF00EA';

            const latStr = `${Math.abs(selectedBase.lat).toFixed(2)}° ${selectedBase.lat >= 0 ? 'N' : 'S'}`;
            const lonStr = `${Math.abs(selectedBase.lon).toFixed(2)}° ${selectedBase.lon >= 0 ? 'E' : 'W'}`;

            crosshair = `
                <g>
                    <!-- Coordinate Lock Marker -->
                    <text x="${(sx + 12).toFixed(1)}" y="${(sy - 12).toFixed(1)}" fill="${targetColor}" font-family="monospace" font-size="9px" font-weight="bold" opacity="0.9">LOCK: ${latStr}, ${lonStr}</text>
                    <!-- Tactical Crosshair lines -->
                    <line x1="${(sx - 12).toFixed(1)}" y1="${sy.toFixed(1)}" x2="${(sx + 12).toFixed(1)}" y2="${sy.toFixed(1)}" stroke="${targetColor}" stroke-width="0.8" opacity="0.8" />
                    <line x1="${sx.toFixed(1)}" y1="${(sy - 12).toFixed(1)}" x2="${sx.toFixed(1)}" y2="${(sy + 12).toFixed(1)}" stroke="${targetColor}" stroke-width="0.8" opacity="0.8" />
                    <!-- Subtle pulsing lock boundary box -->
                    <rect x="${(sx - 6).toFixed(1)}" y="${(sy - 6).toFixed(1)}" width="12" height="12" stroke="${targetColor}" stroke-width="0.8" fill="none" opacity="0.6">
                        <animate attributeName="opacity" values="0.6;0.2;0.6" dur="2s" repeatCount="indefinite" />
                    </rect>
                </g>
            `;
        }

        container.innerHTML = `
            <svg viewBox="0 0 540 270" style="width:100%; height:100%; background:rgba(5,5,5,0.95); border: 1px solid rgba(0, 217, 255, 0.15)">
                <!-- World Map Outlines -->
                <g class="map-landmass">
                    ${countryPaths}
                </g>
                <!-- Coordinate grid lines -->
                <line x1="0" y1="135" x2="540" y2="135" stroke="rgba(0, 217, 255, 0.05)" stroke-width="0.5"/>
                <line x1="270" y1="0" x2="270" y2="270" stroke="rgba(0, 217, 255, 0.05)" stroke-width="0.5"/>
                <!-- grid detail ticks -->
                <circle cx="270" cy="135" r="50" stroke="rgba(0, 217, 255, 0.02)" stroke-width="0.5" fill="none" />
                <circle cx="270" cy="135" r="100" stroke="rgba(0, 217, 255, 0.02)" stroke-width="0.5" fill="none" />
                <!-- Base Pins -->
                <g class="map-pins">
                    ${dots}
                </g>
                <!-- Lock-on Crosshair -->
                ${crosshair}
            </svg>
        `;
    };

    basesFilterSelect.addEventListener('change', () => {
        activeBasesFilter = basesFilterSelect.value;
        loadInstallationsViewer();
        TacticalAudio.playClick();
    });

});
