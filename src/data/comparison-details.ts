export interface ComparisonDetails {
  pricing?: "Free" | "Free tier" | "Paid";
  license?: string;
  accountRequired?: "Yes" | "No" | "Optional";
  offlineSupport?: "Yes" | "Partial" | "No";
  verifiedAt: string;
  sources: string[];
  notes?: string;
}

// Only sourced facts belong here. Omitted fields display as "Not verified".
// Verification date refers to this review, not the tool's release date.
export const COMPARISON_DETAILS: Record<string, ComparisonDetails> = {
  "softwares-tabby": {
    pricing: "Free",
    license: "MIT",
    accountRequired: "No",
    offlineSupport: "Partial",
    verifiedAt: "2026-10-14",
    sources: [
      "https://github.com/Eugeny/tabby",
      "https://github.com/Eugeny/tabby/blob/master/LICENSE",
    ],
    notes:
      "Local terminals work offline; SSH, Telnet, and remote connections need a network.",
  },
  "websites-react-bits": {
    pricing: "Free tier",
    license: "MIT + Commons Clause",
    accountRequired: "No",
    offlineSupport: "Partial",
    verifiedAt: "2026-10-14",
    sources: [
      "https://reactbits.dev/",
      "https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md",
    ],
    notes:
      "The public component library is free; Pro is separate. Copied components can run locally, while the documentation site requires internet access.",
  },
  "softwares-gimp": {
    pricing: "Free",
    license: "GPL-3.0-or-later",
    accountRequired: "No",
    offlineSupport: "Yes",
    verifiedAt: "2026-10-14",
    sources: [
      "https://www.gimp.org/about/",
      "https://www.gimp.org/docs/userfaq.html",
      "https://www.gimp.org/docs/",
    ],
    notes:
      "The installed desktop editor operates on local images without an account.",
  },
  "softwares-raycast": {
    pricing: "Free tier",
    verifiedAt: "2026-10-14",
    sources: ["https://www.raycast.com/pricing"],
    notes:
      "Core features have a free plan; AI and other Pro features require paid plans. Other comparison fields still need verification.",
  },
  "softwares-flameshot": {
    pricing: "Free",
    license: "GPL-3.0",
    verifiedAt: "2026-11-01",
    sources: [
      "https://github.com/flameshot-org/flameshot",
      "https://github.com/flameshot-org/flameshot/blob/master/LICENSE",
    ],
    notes:
      "Screenshot capture and annotation. Third-party components may have additional license terms; check platform installation instructions.",
  },
  "softwares-obs-studio": {
    pricing: "Free",
    license: "GPL-2.0",
    verifiedAt: "2026-11-01",
    sources: [
      "https://obsproject.com/help",
      "https://github.com/obsproject/obs-studio/blob/master/COPYING",
    ],
    notes:
      "Recording and live-streaming software. Streaming and online services require network access; plugin terms can differ.",
  },
  "softwares-omniget": {
    pricing: "Free",
    license: "GPL-3.0",
    verifiedAt: "2026-11-01",
    sources: [
      "https://getomniget.com/about",
      "https://getomniget.com/security",
    ],
    notes:
      "The author's site describes GPL-3.0 licensing. The former public repository returned 404 during review; use the official site for current downloads.",
  },
  "softwares-github-store": {
    license: "Apache-2.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/komi-store/komi-store",
      "https://github.com/komi-store/komi-store/blob/main/LICENSE",
    ],
  },
  "softwares-popcorn-time": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/popcorntime/popcorntime",
      "https://github.com/popcorntime/popcorntime/blob/dev/LICENSE",
    ],
  },
  "softwares-mole": {
    license: "GPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/tw93/Mole",
      "https://github.com/tw93/Mole/blob/main/LICENSE",
    ],
  },
  "softwares-boring-notch": {
    license: "GPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/TheBoredTeam/boring.notch",
      "https://github.com/TheBoredTeam/boring.notch/blob/main/LICENSE",
    ],
  },
  "softwares-darkwrite": {
    license: "MPL-2.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/astudentinearth/darkwrite",
      "https://github.com/astudentinearth/darkwrite/blob/dev/LICENSE",
    ],
  },
  "softwares-utm": {
    license: "Apache-2.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/utmapp/UTM",
      "https://github.com/utmapp/UTM/blob/main/LICENSE",
    ],
  },
  "softwares-niri": {
    license: "GPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/niri-wm/niri",
      "https://github.com/niri-wm/niri/blob/main/LICENSE",
    ],
  },
  "softwares-spicetify-cli": {
    license: "LGPL-2.1",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/spicetify/cli",
      "https://github.com/spicetify/cli/blob/main/LICENSE",
    ],
  },
  "softwares-gemini-watermark-remover": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/GargantuaX/gemini-watermark-remover",
      "https://github.com/GargantuaX/gemini-watermark-remover/blob/main/LICENSE",
    ],
  },
  "softwares-shadps4": {
    license: "GPL-2.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/shadps4-emu/shadPS4",
      "https://github.com/shadps4-emu/shadPS4/blob/main/LICENSE",
    ],
  },
  "softwares-cline": {
    license: "Apache-2.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/cline/cline",
      "https://github.com/cline/cline/blob/main/LICENSE",
    ],
  },
  "softwares-openscreen": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/siddharthvaddem/openscreen",
      "https://github.com/siddharthvaddem/openscreen/blob/main/LICENSE",
    ],
  },
  "softwares-finetune": {
    license: "GPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/ronitsingh10/FineTune",
      "https://github.com/ronitsingh10/FineTune/blob/main/LICENSE",
    ],
  },
  "softwares-scrcpy-gui": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/kil0bit-kb/scrcpy-gui",
      "https://github.com/kil0bit-kb/scrcpy-gui/blob/main/LICENSE",
    ],
  },
  "softwares-codexbar": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/steipete/CodexBar",
      "https://github.com/steipete/CodexBar/blob/main/LICENSE",
    ],
  },
  "softwares-mini-agent": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/MiniMax-AI/Mini-Agent",
      "https://github.com/MiniMax-AI/Mini-Agent/blob/main/LICENSE",
    ],
  },
  "softwares-bettercapture": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/jsattler/BetterCapture",
      "https://github.com/jsattler/BetterCapture/blob/main/LICENSE",
    ],
  },
  "softwares-hidden": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/consolelabs/hidden",
      "https://github.com/consolelabs/hidden/blob/develop/LICENSE",
    ],
  },
  "softwares-iina": {
    license: "GPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/iina/iina",
      "https://github.com/iina/iina/blob/develop/LICENSE",
    ],
  },
  "softwares-bentopdf": {
    license: "AGPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/alam00000/bentopdf",
      "https://github.com/alam00000/bentopdf/blob/main/LICENSE",
    ],
  },
  "softwares-battery-toolkit": {
    license: "BSD-3-Clause",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/mhaeuser/Battery-Toolkit",
      "https://github.com/mhaeuser/Battery-Toolkit/blob/main/LICENSE.txt",
    ],
  },
  "softwares-noutube-desktop": {
    license: "AGPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/nonbili/NouTube-Desktop",
      "https://github.com/nonbili/NouTube-Desktop/blob/main/LICENSE",
    ],
  },
  "softwares-noutube": {
    license: "AGPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/nonbili/NouTube",
      "https://github.com/nonbili/NouTube/blob/main/LICENSE",
    ],
  },
  "softwares-metrolist": {
    license: "GPL-3.0",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/MetrolistGroup/Metrolist",
      "https://github.com/MetrolistGroup/Metrolist/blob/main/LICENSE",
    ],
  },
  "softwares-karaoke-eternal": {
    license: "ISC",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/bhj/KaraokeEternal",
      "https://github.com/bhj/KaraokeEternal/blob/main/LICENSE",
    ],
  },
  "softwares-winshot": {
    license: "BSD-3-Clause",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/mrgoonie/winshot",
      "https://github.com/mrgoonie/winshot/blob/main/LICENSE",
    ],
  },
  "softwares-stats": {
    license: "MIT",
    verifiedAt: "2026-12-20",
    sources: [
      "https://github.com/exelban/stats",
      "https://github.com/exelban/stats/blob/master/LICENSE",
    ],
  },
};
