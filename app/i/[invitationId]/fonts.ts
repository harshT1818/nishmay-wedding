import {
  Baloo_Bhai_2,
  Cinzel,
  Cormorant_Garamond,
  DM_Sans,
  Hind_Vadodara,
  Pinyon_Script,
  Tiro_Devanagari_Sanskrit,
} from "next/font/google";

/*
 * Fonts for the invitation only, so /save-the-date, /live and /admin don't
 * download them. Gujarati faces aren't preloaded: most guests start in
 * English, and they swap in quickly when the language is switched.
 */

const sans = DM_Sans({ variable: "--font-k-sans", subsets: ["latin"] });

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const caps = Cinzel({ variable: "--font-caps", subsets: ["latin"], weight: ["400", "500", "600"] });

const script = Pinyon_Script({ variable: "--font-script", subsets: ["latin"], weight: "400" });

const gujaratiDisplay = Baloo_Bhai_2({
  variable: "--font-gu-display",
  subsets: ["gujarati"],
  weight: ["500", "600", "700"],
  preload: false,
});

const gujaratiBody = Hind_Vadodara({
  variable: "--font-gu-body",
  subsets: ["gujarati"],
  weight: ["400", "500", "600"],
  preload: false,
});

const sanskrit = Tiro_Devanagari_Sanskrit({
  variable: "--font-sanskrit",
  subsets: ["devanagari"],
  weight: "400",
  preload: false,
});

export const inviteFontVariables = [
  sans.variable,
  display.variable,
  caps.variable,
  script.variable,
  gujaratiDisplay.variable,
  gujaratiBody.variable,
  sanskrit.variable,
].join(" ");
