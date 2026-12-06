"use client";

import { useState } from "react";
import { Icon } from "./ui";
import {
    contrastRatio,
    DEFAULT_CUSTOM_OVERRIDES,
    PRESET_LIST,
    resolveThemeTokens,
    THEME_PRESETS,
    type CustomThemeOverrides,
    type MapMode,
    type PresetId,
    type SavedThemeConfig,
} from "@/lib/theme";

type Props = {
    open: boolean;
    config: SavedThemeConfig;
    onChange: (next: SavedThemeConfig) => void;
    onClose: () => void;
};

export default function ThemeStudio({ open, config, onChange, onClose }: Props) {
    const [tab, setTab] = useState<"presets" | "custom">(
        config.kind === "custom" ? "custom" : "presets"
    );

    if (!open) return null;

    const activeTokens = resolveThemeTokens(config);
    const custom: CustomThemeOverrides =
        config.kind === "custom"
            ? config.custom
            : {
                ...DEFAULT_CUSTOM_OVERRIDES,
                bg: activeTokens.bg,
                card: activeTokens.card,
                primary: activeTokens.primary,
                accent: activeTokens.gold,
                text: activeTokens.text,
                mapMode: activeTokens.mapMode,
            };

    const selectPreset = (presetId: PresetId) => {
        onChange({ kind: "preset", presetId });
    };

    const patchCustom = (patch: Partial<CustomThemeOverrides>) => {
        onChange({
            kind: "custom",
            custom: { ...custom, ...patch },
        });
    };

    const textContrast = contrastRatio(activeTokens.bg, activeTokens.text);
    const btnContrast = contrastRatio(activeTokens.primary, activeTokens.onPrimary);
    const lowContrast = textContrast < 4.2 || btnContrast < 3.5;

    return (
        <div
            className="scrim"
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-studio-title"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="theme-studio">
                <div className="drawer-head">
                    <div>
                        <p className="planner-kicker">Appearance</p>
                        <h2 id="theme-studio-title" className="serif">
                            Theme Studio
                        </h2>
                    </div>
                    <button
                        type="button"
                        className="round"
                        onClick={onClose}
                        aria-label="Close Theme Studio"
                    >
                        <Icon d="M6 6l12 12M18 6 6 18" />
                    </button>
                </div>

                <div className="seg" role="group" aria-label="Theme mode">
                    <button
                        type="button"
                        aria-pressed={tab === "presets"}
                        onClick={() => setTab("presets")}
                    >
                        Curated Themes
                    </button>
                    <button
                        type="button"
                        aria-pressed={tab === "custom"}
                        onClick={() => setTab("custom")}
                    >
                        Custom Studio
                    </button>
                </div>

                {/* Live mini-preview */}
                <div
                    className="theme-preview"
                    style={{
                        background: activeTokens.card,
                        borderColor: activeTokens.line,
                        color: activeTokens.text,
                    }}
                >
                    <div className="venue-top">
                        <strong className="serif" style={{ color: activeTokens.head, fontSize: 20 }}>
                            Tea Talk · Eastlake
                        </strong>
                        <span
                            className="num count-tag"
                            style={{
                                borderColor: activeTokens.gold,
                                background: activeTokens.goldSoft,
                                color: activeTokens.goldText,
                            }}
                        >
                            14
                        </span>
                    </div>
                    <p className="fine" style={{ color: activeTokens.muted }}>
                        Live map tiles, pins, cards, and navigation automatically match your palette.
                    </p>
                    <div className="theme-preview-actions">
                        <span
                            className="theme-preview-btn"
                            style={{
                                background: activeTokens.primary,
                                color: activeTokens.onPrimary,
                            }}
                        >
                            Verify I&apos;m Here (+10 pts)
                        </span>
                        <span
                            className="turf-pill"
                            style={{
                                background: activeTokens.goldSoft,
                                color: activeTokens.goldText,
                                borderColor: activeTokens.gold,
                            }}
                        >
                            Eastlake Turf
                        </span>
                    </div>
                </div>

                {lowContrast && (
                    <p className="warn" role="status">
                        Heads up: low contrast between background and text ({textContrast.toFixed(1)}:1). Consider darkening text or lightening the surface.
                    </p>
                )}

                {tab === "presets" ? (
                    <div className="preset-grid" role="radiogroup" aria-label="Curated themes">
                        {PRESET_LIST.map((preset) => {
                            const selected =
                                config.kind === "preset" && config.presetId === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    className={`preset-card ${selected ? "selected" : ""}`}
                                    onClick={() => selectPreset(preset.id)}
                                >
                                    <span className="swatch-row" aria-hidden="true">
                                        {preset.swatches.map((hex, i) => (
                                            <i key={i} style={{ backgroundColor: hex }} />
                                        ))}
                                    </span>
                                    <strong>{preset.name}</strong>
                                    <span className="fine">{preset.tagline}</span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="custom-grid">
                        <label className="swatch-picker">
                            <span>Canvas Background</span>
                            <div className="swatch-input">
                                <input
                                    type="color"
                                    value={custom.bg}
                                    onChange={(e) => patchCustom({ bg: e.target.value })}
                                    aria-label="Canvas background color"
                                />
                                <span className="num">{custom.bg.toUpperCase()}</span>
                            </div>
                        </label>

                        <label className="swatch-picker">
                            <span>Card Surface</span>
                            <div className="swatch-input">
                                <input
                                    type="color"
                                    value={custom.card}
                                    onChange={(e) => patchCustom({ card: e.target.value })}
                                    aria-label="Card surface color"
                                />
                                <span className="num">{custom.card.toUpperCase()}</span>
                            </div>
                        </label>

                        <label className="swatch-picker">
                            <span>Primary Brand &amp; Pins</span>
                            <div className="swatch-input">
                                <input
                                    type="color"
                                    value={custom.primary}
                                    onChange={(e) => patchCustom({ primary: e.target.value })}
                                    aria-label="Primary brand color"
                                />
                                <span className="num">{custom.primary.toUpperCase()}</span>
                            </div>
                        </label>

                        <label className="swatch-picker">
                            <span>Turf &amp; Route Accent</span>
                            <div className="swatch-input">
                                <input
                                    type="color"
                                    value={custom.accent}
                                    onChange={(e) => patchCustom({ accent: e.target.value })}
                                    aria-label="Turf and route accent color"
                                />
                                <span className="num">{custom.accent.toUpperCase()}</span>
                            </div>
                        </label>

                        <label className="swatch-picker">
                            <span>Body Ink</span>
                            <div className="swatch-input">
                                <input
                                    type="color"
                                    value={custom.text}
                                    onChange={(e) => patchCustom({ text: e.target.value })}
                                    aria-label="Body text color"
                                />
                                <span className="num">{custom.text.toUpperCase()}</span>
                            </div>
                        </label>

                        <div className="swatch-picker">
                            <span>3D Map Base Tiles</span>
                            <div className="seg" role="group" aria-label="3D map base tiles">
                                {(["light", "dark"] as MapMode[]).map((m) => (
                                    <button
                                        key={m}
                                        type="button"
                                        aria-pressed={custom.mapMode === m}
                                        onClick={() => patchCustom({ mapMode: m })}
                                    >
                                        {m === "light" ? "Day Tiles" : "Night Tiles"}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                <div className="cta-row">
                    <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                            onChange({ kind: "preset", presetId: "evergreen" });
                            setTab("presets");
                        }}
                    >
                        Reset Default ({THEME_PRESETS.evergreen.name})
                    </button>
                    <button type="button" className="primary" onClick={onClose}>
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}