/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        void: "#030508",
        obsidian: "#06111A",
        qilinRed: "#E71924",
        qilinBlue: "#18C8F5",
        deepRed: "#641225",
        deepBlue: "#0A5D83",
        moon: "#F7FAFC",
        mist: "#9CA3AF"
      },
      fontFamily: {
        sans: ["HarmonyOS Sans SC", "HarmonyOS Sans", "SF Pro Display", "PingFang SC", "Microsoft YaHei", "system-ui", "sans-serif"],
        mono: ["HarmonyOS Sans SC", "HarmonyOS Sans", "JetBrains Mono", "SFMono-Regular", "Consolas", "monospace"]
      },
      boxShadow: {
        glowRed: "0 0 48px rgba(231, 25, 36, 0.28)",
        glowBlue: "0 0 48px rgba(24, 200, 245, 0.24)",
        glass: "0 24px 80px rgba(0, 0, 0, 0.35)"
      }
    }
  },
  plugins: []
};

