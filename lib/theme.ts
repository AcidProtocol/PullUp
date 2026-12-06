export type PresetId =
    | "evergreen"
    | "midnight"
    | "lakefront"
    | "sunset"
    | "neon"
    | "paper";

export type MapMode = "light" | "dark";

export type ThemeTokens = {
    bg: string;
    card: string;
    line: string;
    text: string;
    muted: string;
    primary: string;
    onPrimary: string;
    head: string;
    gold: string;
    goldSoft: string;
    goldText: string;
    glass: string;
    shadow: string;
    warn: string;
    mapMode: MapMode;
    mapLand: string;
    mapWater: string;
    mapGreen: string;
    mapRoad: string;
    mapMajor: string;
    mapLabel: string;
    mapHalo: string;
    mapLowB: string;
    mapHighB: string;
    mapRoute: string;
    mapGlow: string;
};

export type ThemePreset = {
    id: PresetId;
    name: string;
    tagline: string;
    swatches: [string, string, string];
    tokens: ThemeTokens;
};

export type CustomThemeOverrides = {
    baseMode: "day" | "evening";
    bg: string;
    card: string;
    primary: string;
    accent: string;
    text: string;
    mapMode: MapMode;
};

export type SavedThemeConfig =
    | { kind: "preset"; presetId: PresetId }
    | { kind: "custom"; custom: CustomThemeOverrides };

export const THEME_STORAGE_KEY = "pullup.theme.v2";
export const LEGACY_THEME_KEY = "pullup.theme";

export const THEME_PRESETS: Record<PresetId, ThemePreset> = {
    evergreen: {
        id: "evergreen",
        name: "Evergreen Day",
        tagline: "Classic cream & Pacific fir",
        swatches: ["#faf9f6", "#0f3d2e", "#c59b27"],
        tokens: {
            bg: "#faf9f6",
            card: "#f3f1ec",
            line: "#e5dfd3",
            text: "#18181b",
            muted: "#6e6d68",
            primary: "#0f3d2e",
            onPrimary: "#faf9f6",
            head: "#0f3d2e",
            gold: "#c59b27",
            goldSoft: "#fbf6e8",
            goldText: "#7a5d0e",
            glass: "rgba(250, 249, 246, 0.92)",
            shadow: "0 8px 24px rgba(15, 61, 46, 0.06)",
            warn: "#9a3412",
            mapMode: "light",
            mapLand: "#F6F4EE",
            mapWater: "#CBDAD3",
            mapGreen: "#DCE5D3",
            mapRoad: "#FFFFFF",
            mapMajor: "#C9D3C0",
            mapLabel: "#4F5B52",
            mapHalo: "#FAF9F6",
            mapLowB: "#E9DFC4",
            mapHighB: "#B9C8B2",
            mapRoute: "#0F3D2E",
            mapGlow: "#C59B27",
        },
    },
    midnight: {
        id: "midnight",
        name: "Midnight Turf",
        tagline: "Deep forest & burnished gold",
        swatches: ["#0c241b", "#d4af37", "#133327"],
        tokens: {
            bg: "#0c241b",
            card: "#133327",
            line: "rgba(197, 155, 39, 0.24)",
            text: "#faf9f6",
            muted: "#aebcb0",
            primary: "#d4af37",
            onPrimary: "#0c241b",
            head: "#faf9f6",
            gold: "#d4af37",
            goldSoft: "rgba(212, 175, 55, 0.14)",
            goldText: "#e7c969",
            glass: "rgba(12, 36, 27, 0.92)",
            shadow: "0 8px 24px rgba(0, 0, 0, 0.34)",
            warn: "#fdba74",
            mapMode: "dark",
            mapLand: "#0C241B",
            mapWater: "#081B22",
            mapGreen: "#10301F",
            mapRoad: "#1D4636",
            mapMajor: "#2E6049",
            mapLabel: "#CFC8AE",
            mapHalo: "#0C241B",
            mapLowB: "#1F5741",
            mapHighB: "#8C7B3F",
            mapRoute: "#F3D77A",
            mapGlow: "#D4AF37",
        },
    },
    lakefront: {
        id: "lakefront",
        name: "Lakefront Mist",
        tagline: "Cool Lake Sammamish slate & teal",
        swatches: ["#f2f7f9", "#0f4c5c", "#2a9d8f"],
        tokens: {
            bg: "#f2f7f9",
            card: "#e6eff3",
            line: "#cfdce3",
            text: "#10222b",
            muted: "#576e79",
            primary: "#0f4c5c",
            onPrimary: "#f2f7f9",
            head: "#0f4c5c",
            gold: "#2a9d8f",
            goldSoft: "#e2f3f0",
            goldText: "#16695e",
            glass: "rgba(242, 247, 249, 0.92)",
            shadow: "0 8px 24px rgba(15, 76, 92, 0.08)",
            warn: "#b91c1c",
            mapMode: "light",
            mapLand: "#EFF5F7",
            mapWater: "#B8D8E3",
            mapGreen: "#CFE5DF",
            mapRoad: "#FFFFFF",
            mapMajor: "#BDD0D9",
            mapLabel: "#3D5663",
            mapHalo: "#F2F7F9",
            mapLowB: "#DCE8ED",
            mapHighB: "#9EC2CE",
            mapRoute: "#0F4C5C",
            mapGlow: "#2A9D8F",
        },
    },
    sunset: {
        id: "sunset",
        name: "Golden Hour",
        tagline: "Warm terracotta dusk & amber",
        swatches: ["#fdf6f0", "#7c2d12", "#d97706"],
        tokens: {
            bg: "#fdf6f0",
            card: "#f6ebe1",
            line: "#e7d4c4",
            text: "#231712",
            muted: "#786257",
            primary: "#7c2d12",
            onPrimary: "#fdf6f0",
            head: "#7c2d12",
            gold: "#d97706",
            goldSoft: "#fef3c7",
            goldText: "#92400e",
            glass: "rgba(253, 246, 240, 0.92)",
            shadow: "0 8px 24px rgba(124, 45, 18, 0.08)",
            warn: "#b91c1c",
            mapMode: "light",
            mapLand: "#FAF2EB",
            mapWater: "#C9DCE0",
            mapGreen: "#DFE5CE",
            mapRoad: "#FFFFFF",
            mapMajor: "#DEC8B6",
            mapLabel: "#5E493E",
            mapHalo: "#FDF6F0",
            mapLowB: "#EEDBC9",
            mapHighB: "#CFA98B",
            mapRoute: "#7C2D12",
            mapGlow: "#D97706",
        },
    },
    neon: {
        id: "neon",
        name: "Friday Night Lights",
        tagline: "Stadium midnight & electric lime",
        swatches: ["#0b101b", "#a3e635", "#141d2f"],
        tokens: {
            bg: "#0b101b",
            card: "#141d2f",
            line: "rgba(163, 230, 53, 0.22)",
            text: "#f8fafc",
            muted: "#94a3b8",
            primary: "#a3e635",
            onPrimary: "#0b101b",
            head: "#f8fafc",
            gold: "#38bdf8",
            goldSoft: "rgba(56, 189, 248, 0.14)",
            goldText: "#7dd3fc",
            glass: "rgba(11, 16, 27, 0.92)",
            shadow: "0 8px 28px rgba(0, 0, 0, 0.42)",
            warn: "#fb923c",
            mapMode: "dark",
            mapLand: "#0B101B",
            mapWater: "#071626",
            mapGreen: "#0F2422",
            mapRoad: "#1B2840",
            mapMajor: "#2A3E63",
            mapLabel: "#CBD5E1",
            mapHalo: "#0B101B",
            mapLowB: "#1D2B45",
            mapHighB: "#3B5984",
            mapRoute: "#A3E635",
            mapGlow: "#38BDF8",
        },
    },
    paper: {
        id: "paper",
        name: "Editorial Ink",
        tagline: "Crisp monochrome zine & cobalt",
        swatches: ["#ffffff", "#111827", "#2563eb"],
        tokens: {
            bg: "#ffffff",
            card: "#f4f4f5",
            line: "#e4e4e7",
            text: "#09090b",
            muted: "#71717a",
            primary: "#111827",
            onPrimary: "#ffffff",
            head: "#09090b",
            gold: "#2563eb",
            goldSoft: "#eff6ff",
            goldText: "#1d4ed8",
            glass: "rgba(255, 255, 255, 0.92)",
            shadow: "0 8px 24px rgba(0, 0, 0, 0.06)",
            warn: "#dc2626",
            mapMode: "light",
            mapLand: "#F8F8F9",
            mapWater: "#CFE0F5",
            mapGreen: "#E2ECE5",
            mapRoad: "#FFFFFF",
            mapMajor: "#D4D4D8",
            mapLabel: "#3F3F46",
            mapHalo: "#FFFFFF",
            mapLowB: "#E4E4E7",
            mapHighB: "#A1A1AA",
            mapRoute: "#111827",
            mapGlow: "#2563EB",
        },
    },
};

export const PRESET_LIST: ThemePreset[] = Object.values(THEME_PRESETS);

export const DEFAULT_CUSTOM_OVERRIDES: CustomThemeOverrides = {
    baseMode: "day",
    bg: "#faf9f6",
    card: "#f3f1ec",
    primary: "#0f3d2e",
    accent: "#c59b27",
    text: "#18181b",
    mapMode: "light",
};

function hexToRgb(hex: string): [number, number, number] {
    const clean = hex.replace("#", "").trim();
    const full =
        clean.length === 3
            ? clean
                .split("")
                .map((c) => c + c)
                .join("")
            : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    return (
        "#" +
        [clamp(r), clamp(g), clamp(b)]
            .map((x) => x.toString(16).padStart(2, "0"))
            .join("")
    );
}

function mixHex(a: string, b: string, weight: number): string {
    const [r1, g1, b1] = hexToRgb(a);
    const [r2, g2, b2] = hexToRgb(b);
    return rgbToHex(
        r1 + (r2 - r1) * weight,
        g1 + (g2 - g1) * weight,
        b1 + (b2 - b1) * weight
    );
}

export function luminance(hex: string): number {
    const [r, g, b] = hexToRgb(hex).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
    const l1 = luminance(hexA);
    const l2 = luminance(hexB);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return (bright + 0.05) / (dark + 0.05);
}

export function bestOnColor(bgHex: string): string {
    return luminance(bgHex) > 0.42 ? "#111827" : "#faf9f6";
}

export function buildCustomTokens(c: CustomThemeOverrides): ThemeTokens {
    const isDark = luminance(c.bg) < 0.35;
    const [br, bg, bb] = hexToRgb(c.bg);
    const [ar, ag, ab] = hexToRgb(c.accent);
    const onPrimary = bestOnColor(c.primary);
    const line = isDark
        ? `rgba(${ar}, ${ag}, ${ab}, 0.25)`
        : mixHex(c.bg, c.text, 0.14);
    const muted = mixHex(c.text, c.bg, isDark ? 0.36 : 0.44);
    const goldSoft = isDark
        ? `rgba(${ar}, ${ag}, ${ab}, 0.16)`
        : mixHex(c.bg, c.accent, 0.12);
    const goldText = isDark
        ? mixHex(c.accent, "#ffffff", 0.32)
        : mixHex(c.accent, "#000000", 0.34);

    const mapDark = c.mapMode === "dark";
    return {
        bg: c.bg,
        card: c.card,
        line,
        text: c.text,
        muted,
        primary: c.primary,
        onPrimary,
        head: isDark ? c.text : c.primary,
        gold: c.accent,
        goldSoft,
        goldText,
        glass: `rgba(${br}, ${bg}, ${bb}, 0.92)`,
        shadow: isDark
            ? "0 8px 26px rgba(0, 0, 0, 0.36)"
            : "0 8px 24px rgba(15, 23, 42, 0.07)",
        warn: isDark ? "#fdba74" : "#9a3412",
        mapMode: c.mapMode,
        mapLand: mapDark ? mixHex(c.bg, "#060b09", 0.25) : mixHex(c.bg, "#ffffff", 0.3),
        mapWater: mapDark ? "#081b22" : "#cbdbe0",
        mapGreen: mapDark ? "#10301f" : "#dce5d3",
        mapRoad: mapDark ? mixHex(c.card, "#ffffff", 0.12) : "#ffffff",
        mapMajor: mapDark ? mixHex(c.primary, "#ffffff", 0.18) : mixHex(c.bg, c.primary, 0.22),
        mapLabel: mapDark ? "#d6d3c9" : "#4b5563",
        mapHalo: mapDark ? c.bg : "#ffffff",
        mapLowB: mapDark ? mixHex(c.card, "#ffffff", 0.08) : mixHex(c.card, c.accent, 0.16),
        mapHighB: mapDark ? mixHex(c.accent, "#111827", 0.35) : mixHex(c.primary, "#ffffff", 0.45),
        mapRoute: c.primary,
        mapGlow: c.accent,
    };
}

export function resolveThemeTokens(config: SavedThemeConfig): ThemeTokens {
    if (config.kind === "preset") {
        return (THEME_PRESETS[config.presetId] ?? THEME_PRESETS.evergreen).tokens;
    }
    return buildCustomTokens(config.custom);
}

export function applyThemeTokens(config: SavedThemeConfig): ThemeTokens {
    const tokens = resolveThemeTokens(config);
    if (typeof document === "undefined") return tokens;
    const root = document.documentElement;
    const isDark = luminance(tokens.bg) < 0.35;
    root.dataset.theme = isDark ? "evening" : "day";
    root.style.colorScheme = isDark ? "dark" : "light";

    const vars: Record<string, string> = {
        "--bg": tokens.bg,
        "--card": tokens.card,
        "--line": tokens.line,
        "--text": tokens.text,
        "--muted": tokens.muted,
        "--primary": tokens.primary,
        "--on-primary": tokens.onPrimary,
        "--head": tokens.head,
        "--gold": tokens.gold,
        "--gold-soft": tokens.goldSoft,
        "--gold-text": tokens.goldText,
        "--glass": tokens.glass,
        "--shadow": tokens.shadow,
        "--warn": tokens.warn,
    };
    for (const [k, v] of Object.entries(vars)) {
        root.style.setProperty(k, v);
    }
    document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach((m) => m.setAttribute("content", tokens.bg));
    return tokens;
}

export function loadSavedTheme(): SavedThemeConfig {
    if (typeof window === "undefined") {
        return { kind: "preset", presetId: "evergreen" };
    }
    try {
        const raw = localStorage.getItem(THEME_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as SavedThemeConfig;
            if (parsed.kind === "preset" && parsed.presetId in THEME_PRESETS) {
                return parsed;
            }
            if (parsed.kind === "custom" && parsed.custom?.bg && parsed.custom?.primary) {
                return {
                    kind: "custom",
                    custom: { ...DEFAULT_CUSTOM_OVERRIDES, ...parsed.custom },
                };
            }
        }
        const legacy = localStorage.getItem(LEGACY_THEME_KEY);
        if (legacy === "evening") {
            return { kind: "preset", presetId: "midnight" };
        }
    } catch { }
    return { kind: "preset", presetId: "evergreen" };
}

export function saveThemeConfig(config: SavedThemeConfig) {
    try {
        localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
        const tokens = resolveThemeTokens(config);
        localStorage.setItem(
            LEGACY_THEME_KEY,
            luminance(tokens.bg) < 0.35 ? "evening" : "day"
        );
    } catch { }
}