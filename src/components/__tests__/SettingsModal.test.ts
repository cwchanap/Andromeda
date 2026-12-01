import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, cleanup, waitFor } from "@testing-library/svelte";
import SettingsModal from "@/components/SettingsModal.svelte";
import settingsModalSource from "@/components/SettingsModal.svelte?raw";
import SettingsModalHarness from "./fixtures/SettingsModalHarness.svelte";
import type { GameSettings } from "@/stores/gameStore";

const defaultSettings: GameSettings = {
    enableAnimations: true,
    audioEnabled: true,
    controlSensitivity: 1.0,
    graphicsQuality: "medium",
    showControlHints: true,
    orbitSpeedMultiplier: 1.0,
    highContrastMode: false,
    reducedMotion: false,
    enableKeyboardNavigation: true,
    announceSceneChanges: true,
    screenReaderMode: false,
};

const testTranslations: Record<string, string> = {
    "settings.title": "Game Settings",
    "settings.configuration": "Configuration",
    "settings.language": "Language",
    "settings.visual": "Visual Settings",
    "settings.enableAnimations": "Enable Animations",
    "settings.enableAnimationsDesc":
        "Enable planet rotation and orbital animations",
    "settings.graphicsQuality": "Graphics Quality",
    "settings.graphicsQualityDesc": "Adjust rendering quality for performance",
    "settings.qualityLow": "Low",
    "settings.qualityMedium": "Medium",
    "settings.qualityHigh": "High",
    "settings.showControlHints": "Show Control Hints",
    "settings.showControlHintsDesc":
        "Display helpful control hints in the game",
    "settings.audio": "Audio Settings",
    "settings.enableAudio": "Enable Audio",
    "settings.enableAudioDesc": "Enable background music and sound effects",
    "settings.control": "Control Settings",
    "settings.mouseSensitivity": "Mouse Sensitivity",
    "settings.sensitivitySlow": "Slow (0.1x)",
    "settings.sensitivityFast": "Fast (2.0x)",
    "settings.accessibility": "Accessibility Settings",
    "settings.highContrast": "High Contrast Mode",
    "settings.highContrastDesc":
        "Enable high contrast colors for better visibility",
    "settings.reducedMotion": "Reduced Motion",
    "settings.reducedMotionDesc": "Minimize animations and transitions",
    "settings.keyboardNavigation": "Keyboard Navigation",
    "settings.keyboardNavigationDesc":
        "Enable keyboard controls for 3D navigation",
    "settings.announceSceneChanges": "Announce Scene Changes",
    "settings.announceSceneChangesDesc":
        "Announce when celestial bodies are selected",
    "settings.screenReaderMode": "Screen Reader Mode",
    "settings.screenReaderModeDesc": "Optimize interface for screen readers",
    "settings.resetDefaults": "Reset to Defaults",
    "settings.save": "Save Settings",
    "action.cancel": "Cancel",
    "action.close": "Close",
    "action.save": "Save",
};

describe("SettingsModal", () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    describe("Closed State", () => {
        it("should not show settings content when closed", () => {
            const { queryByText } = render(SettingsModal, {
                props: {
                    isOpen: false,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            expect(queryByText("Game Settings")).toBeNull();
        });
    });

    describe("Open State", () => {
        it("should render without crashing when open", () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            expect(container).toBeTruthy();
        });

        it("should show Game Settings header when open", () => {
            const { getByText } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            expect(getByText("Game Settings")).toBeTruthy();
        });

        it("should render the shared modal shell with the settings label and active language", () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    lang: "zh",
                    translations: testTranslations,
                },
            });
            const dialog = container.querySelector(".ui-modal-dialog");
            const languageGroup = container.querySelector(
                '[role="group"][aria-label="Language"]',
            );

            const titleId = dialog?.getAttribute("aria-labelledby");
            expect(titleId).toBe("settings-title");
            expect(
                container.querySelector(`#${titleId}`)?.textContent?.trim(),
            ).toBe("Game Settings");
            expect(languageGroup).toBeTruthy();
            expect(
                languageGroup
                    ?.querySelector('.lang-btn.is-active[aria-pressed="true"]')
                    ?.textContent?.trim(),
            ).toBe("中文");
        });

        it("should show Visual Settings section", () => {
            const { getByText } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            expect(getByText("Visual Settings")).toBeTruthy();
        });

        it("should show Accessibility Settings section", () => {
            const { getByText } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            expect(getByText("Accessibility Settings")).toBeTruthy();
        });

        it("should show Save Settings button", () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            const buttons = Array.from(container.querySelectorAll("button"));
            const saveBtn = buttons.find((b) =>
                b.textContent?.toLowerCase().includes("save"),
            );
            expect(saveBtn).toBeTruthy();
        });

        it("should show Reset to Defaults button", () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            const buttons = Array.from(container.querySelectorAll("button"));
            const resetBtn = buttons.find((b) =>
                b.textContent?.toLowerCase().includes("reset"),
            );
            expect(resetBtn).toBeTruthy();
        });

        it("should keep the three action buttons in a narrow-viewport stack", () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            const actions = container.querySelector(".settings-actions");
            const trailing = actions?.querySelector(
                ".settings-actions-trailing",
            );
            const actionButtons = Array.from(
                actions?.querySelectorAll("button") ?? [],
            );
            const settingsStyles =
                settingsModalSource.match(/<style>([\s\S]*?)<\/style>/)?.[1] ??
                "";
            const narrowViewportRules = settingsStyles.slice(
                settingsStyles.indexOf("@media (max-width: 480px)"),
            );

            // jsdom cannot measure the rendered bounds; the action slot's order
            // plus the component's narrow-viewport CSS protects the layout contract.
            expect(actions).not.toBeNull();
            expect(trailing).not.toBeNull();
            expect(
                actionButtons.map((button) => button.textContent?.trim()),
            ).toEqual(["Reset to Defaults", "Cancel", "Save Settings"]);
            expect(narrowViewportRules).toContain("@media (max-width: 480px)");
            expect(narrowViewportRules).toMatch(
                /\.settings-actions[^{}]*\{[^{}]*flex-direction:\s*column/,
            );
            expect(narrowViewportRules).toMatch(
                /\.settings-actions-trailing[^{}]*\{[^{}]*flex-direction:\s*column/,
            );
            expect(narrowViewportRules).toMatch(
                /button[^{}]*\{[^{}]*width:\s*100%/,
            );
        });

        it("should dispatch save and close when Save is clicked", async () => {
            const save = vi.fn();
            const close = vi.fn();
            const { container } = render(SettingsModalHarness, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                    onSave: save,
                    onClose: close,
                },
            });

            const saveButton = Array.from(
                container.querySelectorAll("button"),
            ).find((button) => button.textContent?.includes("Save Settings"));
            await fireEvent.click(saveButton!);

            expect(save).toHaveBeenCalledWith(
                expect.objectContaining({ graphicsQuality: "medium" }),
            );
            expect(close).toHaveBeenCalledTimes(1);
        });

        it("should show graphics quality options", () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            expect(container.textContent?.toLowerCase()).toContain("quality");
        });
    });

    describe("Interactions", () => {
        it("should dispatch close from the shell close button, Escape, and backdrop", async () => {
            const closeFromButton = vi.fn();
            const buttonRender = render(SettingsModalHarness, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                    onClose: closeFromButton,
                },
            });
            await fireEvent.click(
                buttonRender.container.querySelector(".ui-modal-close")!,
            );
            expect(closeFromButton).toHaveBeenCalledTimes(1);
            buttonRender.unmount();

            const closeFromEscape = vi.fn();
            const escapeRender = render(SettingsModalHarness, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                    onClose: closeFromEscape,
                },
            });
            await fireEvent.keyDown(
                escapeRender.container.querySelector(".ui-modal-overlay")!,
                { key: "Escape" },
            );
            expect(closeFromEscape).toHaveBeenCalledTimes(1);
            escapeRender.unmount();

            const closeFromBackdrop = vi.fn();
            const backdropRender = render(SettingsModalHarness, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                    onClose: closeFromBackdrop,
                },
            });
            await fireEvent.click(
                backdropRender.container.querySelector(".ui-modal-overlay")!,
            );
            expect(closeFromBackdrop).toHaveBeenCalledTimes(1);
        });

        it("should restore focus after the shell closes", async () => {
            const requestAnimationFrame = vi
                .spyOn(globalThis, "requestAnimationFrame")
                .mockImplementation(function (callback) {
                    queueMicrotask(() => callback(0));
                    return 1;
                });
            const trigger = document.createElement("button");
            trigger.type = "button";
            document.body.append(trigger);
            trigger.focus();

            try {
                const { container, rerender } = render(SettingsModal, {
                    props: {
                        isOpen: false,
                        currentSettings: defaultSettings,
                        translations: testTranslations,
                    },
                });

                await rerender({ isOpen: true });
                await waitFor(() =>
                    expect(document.activeElement).toBe(
                        container.querySelector(".ui-modal-close"),
                    ),
                );

                await rerender({ isOpen: false });
                await waitFor(() =>
                    expect(document.activeElement).toBe(trigger),
                );
            } finally {
                requestAnimationFrame.mockRestore();
                trigger.remove();
            }
        });

        it("should reset form to default values when Reset button is clicked", async () => {
            // Start with non-default value for animations
            const modifiedSettings = {
                ...defaultSettings,
                enableAnimations: false,
            };
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: modifiedSettings,
                    translations: testTranslations,
                },
            });
            const buttons = Array.from(container.querySelectorAll("button"));
            const resetBtn = buttons.find((b) =>
                b.textContent?.toLowerCase().includes("reset"),
            );
            expect(resetBtn).toBeTruthy();
            await fireEvent.click(resetBtn!);
            // After reset, Enable Animations checkbox should be checked (default = true)
            const animationsCheckbox = container.querySelector(
                "input[aria-label='Enable Animations']",
            ) as HTMLInputElement;
            expect(animationsCheckbox?.checked).toBe(true);
        });

        it("should toggle checkboxes without throwing", async () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            const checkboxes = container.querySelectorAll(
                "input[type='checkbox']",
            );
            for (const checkbox of Array.from(checkboxes).slice(0, 3)) {
                expect(() => fireEvent.click(checkbox)).not.toThrow();
            }
        });

        it("should update graphicsQuality select value when changed", async () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            const select = container.querySelector(
                "select",
            ) as HTMLSelectElement;
            expect(select).toBeTruthy();
            await fireEvent.change(select, { target: { value: "high" } });
            expect(select.value).toBe("high");
        });

        it("should update range inputs without throwing", async () => {
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: defaultSettings,
                    translations: testTranslations,
                },
            });
            const ranges = container.querySelectorAll("input[type='range']");
            for (const range of Array.from(ranges)) {
                expect(() =>
                    fireEvent.input(range, { target: { value: "2.0" } }),
                ).not.toThrow();
            }
        });
    });

    describe("Current Settings Reflection", () => {
        it("should reflect highContrastMode=true on the High Contrast Mode checkbox", () => {
            const highContrastSettings = {
                ...defaultSettings,
                highContrastMode: true,
            };
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: highContrastSettings,
                    translations: testTranslations,
                },
            });
            const highContrastCheckbox = container.querySelector(
                "input[aria-label='High Contrast Mode']",
            ) as HTMLInputElement;
            expect(highContrastCheckbox).toBeTruthy();
            expect(highContrastCheckbox.checked).toBe(true);
        });

        it("should reflect low graphics quality in the select element", () => {
            const lowSettings = {
                ...defaultSettings,
                graphicsQuality: "low" as const,
            };
            const { container } = render(SettingsModal, {
                props: {
                    isOpen: true,
                    currentSettings: lowSettings,
                    translations: testTranslations,
                },
            });
            const select = container.querySelector(
                "select",
            ) as HTMLSelectElement;
            expect(select).toBeTruthy();
            expect(select.value).toBe("low");
        });
    });
});
