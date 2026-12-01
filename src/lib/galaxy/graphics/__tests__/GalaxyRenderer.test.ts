/* eslint-disable @typescript-eslint/no-explicit-any */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as THREE from "three";
import { GalaxyRenderer } from "../GalaxyRenderer";
import { GalaxySceneManager } from "../GalaxySceneManager";
import type { GalaxyData, GalaxyConfig, GalaxyEvents } from "../../types";

describe("GalaxyRenderer", () => {
    let container: HTMLElement;
    let mockGalaxyData: GalaxyData;
    let mockConfig: Partial<GalaxyConfig>;
    let mockEvents: GalaxyEvents;

    beforeEach(() => {
        // Setup DOM container
        container = document.createElement("div");
        Object.defineProperty(container, "clientWidth", {
            value: 800,
            writable: true,
        });
        Object.defineProperty(container, "clientHeight", {
            value: 600,
            writable: true,
        });
        document.body.appendChild(container);

        // Mock galaxy data
        mockGalaxyData = {
            id: "milky-way",
            name: "Milky Way",
            description: "Our galaxy",
            starSystems: [
                {
                    id: "sol",
                    name: "Solar System",
                    description: "Our solar system",
                    systemType: "solar",
                    position: new THREE.Vector3(0, 0, 0),
                    distanceFromEarth: 0,
                    stars: [
                        {
                            id: "sun",
                            name: "Sun",
                            type: "star",
                            description:
                                "The star at the center of our solar system",
                            keyFacts: {
                                diameter: "1,392,700 km",
                                distanceFromSun: "0 km",
                                orbitalPeriod: "N/A",
                                composition: ["Hydrogen", "Helium"],
                                temperature: "5,500°C",
                            },
                            images: ["/images/sun.jpg"],
                            scale: 1.0,
                            position: new THREE.Vector3(0, 0, 0),
                            material: {
                                color: "#FFFF00",
                                emissive: "#444400",
                            },
                        },
                    ],
                    metadata: {
                        spectralClass: "G2V",
                        hasExoplanets: true,
                        numberOfPlanets: 8,
                        habitableZone: true,
                    },
                    visual: {
                        brightness: 1.0,
                        colorIndex: 0.65,
                        scale: 1.0,
                        glowIntensity: 0.5,
                    },
                },
            ],
            center: new THREE.Vector3(0, 0, 0),
            scale: 1.0,
            boundingRadius: 50000,
        };

        // Mock configuration
        mockConfig = {
            enableControls: true,
            enableAnimations: true,
            enableMobileOptimization: false,
            antialiasing: true,
            performanceMode: "medium",
            starFieldDensity: 1.0,
            backgroundStarCount: 2000,
            enableSolLabel: true,
            enableDistanceIndicators: true,
            maxRenderDistance: 50,
            enableBloom: false,
            enableStarGlow: true,
            starGlowIntensity: 1.0,
        };

        // Mock events
        mockEvents = {
            onStarSystemSelect: vi.fn(),
            onCameraChange: vi.fn(),
            onSystemLoad: vi.fn(),
            onError: vi.fn(),
        };

        // Reset mocks
        vi.clearAllMocks();
    });

    afterEach(() => {
        document.body.removeChild(container);
    });

    it("initializes with correct default configuration", () => {
        const renderer = new GalaxyRenderer(container);

        expect(renderer).toBeDefined();
        expect(container.children.length).toBe(1); // Canvas added during construction
        expect(container.children[0].tagName.toLowerCase()).toBe("canvas");
    });

    it("initializes with custom configuration", () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);

        expect(renderer).toBeDefined();
    });

    it("initializes successfully with galaxy data", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);

        await expect(
            renderer.initialize(mockGalaxyData),
        ).resolves.toBeUndefined();

        expect(mockEvents.onSystemLoad).toHaveBeenCalled();
        expect(container.children.length).toBe(1); // Canvas should be added
    });

    it("handles initialization errors gracefully", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);

        // Mock scene manager initialization to throw error
        const errorMessage = "Scene initialization failed";
        vi.spyOn(
            GalaxySceneManager.prototype,
            "initialize",
        ).mockRejectedValueOnce(new Error(errorMessage));

        await expect(renderer.initialize(mockGalaxyData)).rejects.toThrow(
            errorMessage,
        );
        expect(mockEvents.onError).toHaveBeenCalledWith(expect.any(Error));
    });

    it("prevents double initialization", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);

        await renderer.initialize(mockGalaxyData);

        // Second initialization should be ignored
        const consoleSpy = vi.spyOn(console, "warn");
        await renderer.initialize(mockGalaxyData);

        expect(consoleSpy).toHaveBeenCalledWith(
            "GalaxyRenderer already initialized",
        );
    });

    it("sets up renderer with correct configuration", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        // Check that renderer was configured correctly
        const webGLRenderer = (renderer as any).renderer;
        expect(webGLRenderer.setSize).toHaveBeenCalledWith(800, 600);
        expect(webGLRenderer.setPixelRatio).toHaveBeenCalled();
        expect(webGLRenderer.shadowMap.enabled).toBe(false);
    });

    it("sets up camera with correct properties", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const camera = (renderer as any).camera;
        expect(camera.aspect).toBe(800 / 600);
        expect(camera.near).toBe(0.1);
        expect(camera.far).toBe(1000);
    });

    it("sets up orbit controls correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const controls = (renderer as any).controls;
        expect(controls.enableDamping).toBe(true);
        expect(controls.dampingFactor).toBe(0.05);
        expect(controls.enableZoom).toBe(true);
        expect(controls.enableRotate).toBe(true);
        expect(controls.enablePan).toBe(true);
    });

    it("handles window resize correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        // Change container size
        Object.defineProperty(container, "clientWidth", {
            value: 1024,
            writable: true,
        });
        Object.defineProperty(container, "clientHeight", {
            value: 768,
            writable: true,
        });

        renderer.onResize();

        const camera = (renderer as any).camera;
        const webGLRenderer = (renderer as any).renderer;

        expect(camera.aspect).toBe(1024 / 768);
        expect(webGLRenderer.setSize).toHaveBeenCalledWith(1024, 768);
    });

    it("starts and stops render loop correctly", async () => {
        // Mock requestAnimationFrame before initializing
        const mockRaf = vi
            .spyOn(global, "requestAnimationFrame")
            .mockImplementation(function (callback) {
                // Execute callback once to simulate frame
                setTimeout(() => callback(performance.now()), 0);
                return 1;
            });

        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        // Check that animation loop is started
        expect((renderer as any).animationId).not.toBeNull();

        // The render loop should have been started during initialization
        expect(mockRaf).toHaveBeenCalled();

        mockRaf.mockRestore();
    });

    it("updates scene elements correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const updateSpy = vi.spyOn(renderer as any, "update");
        const renderSpy = vi.spyOn(renderer as any, "render");

        // Manually call update and render (normally done by animation loop)
        (renderer as any).update();
        (renderer as any).render();

        expect(updateSpy).toHaveBeenCalled();
        expect(renderSpy).toHaveBeenCalled();
    });

    it("handles mouse click events correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        // Create a mock star mesh
        const mockStarMesh = new THREE.Mesh();
        mockStarMesh.userData = { systemId: "sol" };

        // Mock the star system manager methods
        const starSystemManager = (renderer as any).starSystemManager;
        vi.spyOn(starSystemManager, "getAllStarMeshes").mockReturnValue([
            mockStarMesh,
        ]);
        vi.spyOn(starSystemManager, "getSystemIdFromMesh").mockReturnValue(
            "sol",
        );

        // Mock raycaster intersection
        globalThis.__threeRaycasterIntersects = [{ object: mockStarMesh }];

        // Create and dispatch click event
        const clickEvent = new MouseEvent("click", {
            clientX: 400,
            clientY: 300,
        });

        const canvas = container.querySelector("canvas");
        expect(canvas).toBeTruthy();

        canvas!.dispatchEvent(clickEvent);

        expect(mockEvents.onStarSystemSelect).toHaveBeenCalledWith(
            mockGalaxyData.starSystems[0],
        );
    });

    it("handles mouse move hover effects", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        // Create a mock star mesh
        const mockStarMesh = new THREE.Mesh();
        mockStarMesh.userData = { systemId: "sol" };

        // Mock the star system manager methods
        const starSystemManager = (renderer as any).starSystemManager;
        vi.spyOn(starSystemManager, "getAllStarMeshes").mockReturnValue([
            mockStarMesh,
        ]);
        vi.spyOn(starSystemManager, "getSystemIdFromMesh").mockReturnValue(
            "sol",
        );

        // Mock raycaster intersection
        globalThis.__threeRaycasterIntersects = [{ object: mockStarMesh }];

        // Create and dispatch mousemove event
        const moveEvent = new MouseEvent("mousemove", {
            clientX: 400,
            clientY: 300,
        });

        const canvas = container.querySelector("canvas");
        canvas!.dispatchEvent(moveEvent);

        // Should highlight the system
        expect((renderer as any).hoveredSystemId).toBe("sol");
    });

    it("focuses on star system correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        renderer.focusOnStarSystem("sol");

        const controls = (renderer as any).controls;
        expect(controls.target).toBeDefined();
        expect(controls.update).toHaveBeenCalled();
    });

    it("highlights star system correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        // Mock the star system manager method
        const starSystemManager = (renderer as any).starSystemManager;
        const highlightSpy = vi.spyOn(starSystemManager, "highlightStarSystem");

        renderer.highlightStarSystem("sol", true);

        // The star system manager should handle the highlighting
        expect(highlightSpy).toHaveBeenCalledWith("sol", true);
    });

    it("gets camera state correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const cameraState = renderer.getCameraState();

        expect(cameraState).toHaveProperty("position");
        expect(cameraState).toHaveProperty("target");
        expect(cameraState).toHaveProperty("zoom");
        expect(cameraState).toHaveProperty("fov");
    });

    it("sets camera state correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const newState = {
            position: new THREE.Vector3(10, 10, 10),
            target: new THREE.Vector3(0, 0, 0),
            fov: 60,
        };

        renderer.setCameraState(newState);

        const camera = (renderer as any).camera;
        const controls = (renderer as any).controls;

        expect(camera.position.x).toBe(newState.position.x);
        expect(camera.position.y).toBe(newState.position.y);
        expect(camera.position.z).toBe(newState.position.z);
        expect(controls.target.x).toBe(newState.target.x);
        expect(controls.target.y).toBe(newState.target.y);
        expect(controls.target.z).toBe(newState.target.z);
        expect(camera.fov).toBe(60);
    });

    it("gets rendering statistics correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const stats = renderer.getStats();

        expect(stats).toHaveProperty("fps");
        expect(stats).toHaveProperty("frameTime");
        expect(stats).toHaveProperty("starSystemCount");
        expect(stats).toHaveProperty("backgroundStarCount");
        expect(stats).toHaveProperty("renderCalls");
        expect(stats).toHaveProperty("triangleCount");
        expect(stats).toHaveProperty("memoryUsage");
    });

    it("updates configuration correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const newConfig = {
            enableControls: false,
            enableAnimations: false,
            maxRenderDistance: 100,
        };

        renderer.updateConfig(newConfig);

        const controls = (renderer as any).controls;
        expect(controls.enabled).toBe(false);
    });

    it("disposes resources correctly", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        renderer.dispose();

        expect((renderer as any).isDisposed).toBe(true);
        expect((renderer as any).animationId).toBeNull();
    });

    it("prevents operations when disposed", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        renderer.dispose();

        // These operations should be no-ops when disposed
        renderer.onResize();
        renderer.focusOnStarSystem("sol");
        renderer.updateConfig({ enableControls: false });
    });

    it("focuses on star system without animation (lines 422-425)", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        renderer.focusOnStarSystem("sol", false);

        const controls = (renderer as any).controls;
        const camera = (renderer as any).camera;
        expect(camera.position).toBeDefined();
        expect(controls.target).toBeDefined();
        expect(controls.update).toHaveBeenCalled();
    });

    it("findIntersectedStarSystem returns null when no intersections (line 317)", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const starSystemManager = (renderer as any).starSystemManager;
        vi.spyOn(starSystemManager, "getAllStarMeshes").mockReturnValue([]);

        // No raycaster intersections
        globalThis.__threeRaycasterIntersects = [];

        const moveEvent = new MouseEvent("mousemove", {
            clientX: 100,
            clientY: 100,
        });
        const canvas = container.querySelector("canvas");
        canvas!.dispatchEvent(moveEvent);

        expect((renderer as any).hoveredSystemId).toBeNull();
    });

    it("handles touchend event (line 283)", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const mockStarMesh = new THREE.Mesh();
        mockStarMesh.userData = { systemId: "sol" };

        const starSystemManager = (renderer as any).starSystemManager;
        vi.spyOn(starSystemManager, "getAllStarMeshes").mockReturnValue([
            mockStarMesh,
        ]);
        vi.spyOn(starSystemManager, "getSystemIdFromMesh").mockReturnValue(
            "sol",
        );
        globalThis.__threeRaycasterIntersects = [{ object: mockStarMesh }];

        const canvas = container.querySelector("canvas")!;
        // Create a mock touch object
        const mockTouch = { clientX: 400, clientY: 300 };
        const touchEndEvent = new Event("touchend") as unknown as TouchEvent;
        Object.defineProperty(touchEndEvent, "changedTouches", {
            value: [mockTouch],
        });
        canvas.dispatchEvent(touchEndEvent);

        expect(mockEvents.onStarSystemSelect).toHaveBeenCalledWith(
            mockGalaxyData.starSystems[0],
        );
    });

    it("resets previous hover when moving away from system (lines 245-249)", async () => {
        const renderer = new GalaxyRenderer(container, mockConfig, mockEvents);
        await renderer.initialize(mockGalaxyData);

        const mockStarMesh = new THREE.Mesh();
        mockStarMesh.userData = { systemId: "sol" };
        const starSystemManager = (renderer as any).starSystemManager;
        const highlightSpy = vi.spyOn(starSystemManager, "highlightStarSystem");
        vi.spyOn(starSystemManager, "getAllStarMeshes").mockReturnValue([
            mockStarMesh,
        ]);
        vi.spyOn(starSystemManager, "getSystemIdFromMesh").mockReturnValue(
            "sol",
        );
        const canvas = container.querySelector("canvas")!;

        // First hover over the system
        globalThis.__threeRaycasterIntersects = [{ object: mockStarMesh }];
        canvas.dispatchEvent(
            new MouseEvent("mousemove", { clientX: 400, clientY: 300 }),
        );
        expect((renderer as any).hoveredSystemId).toBe("sol");

        // Now move away (no intersections) — triggers "reset previous hover" branch
        globalThis.__threeRaycasterIntersects = [];
        vi.spyOn(starSystemManager, "getSystemIdFromMesh").mockReturnValue(
            null,
        );
        canvas.dispatchEvent(
            new MouseEvent("mousemove", { clientX: 10, clientY: 10 }),
        );

        // Should have called highlightStarSystem with false to unhighlight
        expect(highlightSpy).toHaveBeenCalledWith("sol", false);
        expect((renderer as any).hoveredSystemId).toBeNull();
    });

    describe("GalaxyRenderer — Sol framing", () => {
        it("positions the camera close enough to see the origin on initialize", async () => {
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            await renderer.initialize(mockGalaxyData);
            const cam = (renderer as any).camera;
            const dist = Math.sqrt(
                cam.position.x ** 2 + cam.position.y ** 2 + cam.position.z ** 2,
            );
            expect(dist).toBeLessThanOrEqual(10);
        });

        it("forwards setDistanceLinesVisible to the star system manager", async () => {
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            await renderer.initialize(mockGalaxyData);
            const ssm = (renderer as any).starSystemManager;
            const spy = vi.spyOn(ssm, "setDistanceLinesVisible");
            renderer.setDistanceLinesVisible(false);
            expect(spy).toHaveBeenCalledWith(false);
        });

        it("replays reduced-motion preference set before initialize()", async () => {
            // GalaxyWrapper's reactive `$: if (renderer) renderer.setReducedMotion(...)`
            // fires when the renderer is assigned, which happens BEFORE `await
            // initialize()` resolves and creates starSystemManager. The cached
            // value must be replayed once the manager exists, otherwise the Sol
            // marker pulse animates for reduced-motion users on first load.
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            // Called before initialize() — manager does not exist yet.
            renderer.setReducedMotion(true);
            expect((renderer as any).reducedMotion).toBe(true);

            await renderer.initialize(mockGalaxyData);
            const ssm = (renderer as any).starSystemManager;
            // The manager must have received the preference during init.
            expect(ssm.reducedMotion).toBe(true);

            // Subsequent calls still forward live.
            const spy = vi.spyOn(ssm, "setReducedMotion");
            renderer.setReducedMotion(false);
            expect(spy).toHaveBeenCalledWith(false);
            expect((renderer as any).reducedMotion).toBe(false);
        });

        it("replays setSolLabelVisible(false) called before initialize()", async () => {
            // GalaxyWrapper's reactive `$: if (renderer) renderer.setSolLabelVisible(...)`
            // fires when the renderer is assigned, which happens BEFORE `await
            // initialize()` resolves and creates starSystemManager. Without
            // caching, the call is a no-op and init creates the Sol label
            // visible (per default config), losing the user's toggle. The
            // cached value must be replayed once the manager exists.
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            // Called before initialize() — manager does not exist yet.
            renderer.setSolLabelVisible(false);

            await renderer.initialize(mockGalaxyData);
            const ssm = (renderer as any).starSystemManager;
            // The label must have been hidden during init replay.
            const label =
                ssm.solMarkerGroup.getObjectByName("sol-marker-label");
            expect(label).toBeDefined();
            expect(label.visible).toBe(false);

            // Subsequent calls still forward live.
            const spy = vi.spyOn(ssm, "setSolLabelVisible");
            renderer.setSolLabelVisible(true);
            expect(spy).toHaveBeenCalledWith(true);
        });

        it("replays setDistanceLinesVisible(false) called before initialize()", async () => {
            // Same race as Sol Label: the reactive block fires before init
            // creates the distance lines, so the no-op call is lost and init
            // creates the lines visible. The cached value must be replayed.
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            // Called before initialize() — manager does not exist yet.
            renderer.setDistanceLinesVisible(false);

            await renderer.initialize(mockGalaxyData);
            const ssm = (renderer as any).starSystemManager;
            // Every distance line must have been hidden during init replay.
            const lines = Array.from(
                ssm.distanceLinesBySystem.values() as IterableIterator<any>,
            );
            expect(lines.length).toBeGreaterThan(0);
            for (const line of lines) {
                expect(line.visible).toBe(false);
            }

            // Subsequent calls still forward live.
            const spy = vi.spyOn(ssm, "setDistanceLinesVisible");
            renderer.setDistanceLinesVisible(true);
            expect(spy).toHaveBeenCalledWith(true);
        });
    });

    describe("GalaxyRenderer — controls change & config toggles", () => {
        it("fires onCameraChange when the orbit controls dispatch a change event", async () => {
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            await renderer.initialize(mockGalaxyData);
            // The OrbitControls mock records addEventListener calls; find
            // the "change" listener registered in setupControls() and
            // invoke it directly to exercise the callback body.
            const controls = (renderer as any).controls;
            const addCalls = controls.addEventListener.mock.calls as Array<
                [string, () => void]
            >;
            const changeCall = addCalls.find(([evt]) => evt === "change");
            expect(changeCall).toBeTruthy();
            changeCall![1]();
            expect(mockEvents.onCameraChange).toHaveBeenCalledTimes(1);
            const args = (mockEvents.onCameraChange as any).mock.calls[0];
            // First arg is the camera position, second is the zoom magnitude.
            expect(args[0]).toBeDefined();
            expect(typeof args[1]).toBe("number");
        });

        it("updateConfig(enableStarGlow) forwards to setStarGlowVisible", async () => {
            const renderer = new GalaxyRenderer(
                container,
                mockConfig,
                mockEvents,
            );
            await renderer.initialize(mockGalaxyData);
            const ssm = (renderer as any).starSystemManager;
            const spy = vi.spyOn(ssm, "setStarGlowVisible");
            renderer.updateConfig({ enableStarGlow: false });
            expect(spy).toHaveBeenCalledWith(false);
            renderer.updateConfig({ enableStarGlow: true });
            expect(spy).toHaveBeenCalledWith(true);
        });
    });
});
