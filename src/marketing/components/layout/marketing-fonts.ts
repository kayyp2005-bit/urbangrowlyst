import { Big_Shoulders, Karla, Spline_Sans_Mono } from "next/font/google";

const shoulders = Big_Shoulders({
  subsets: ["latin"],
  variable: "--font-shoulders",
  weight: ["600", "700", "800", "900"],
  display: "swap",
});
const karla = Karla({ subsets: ["latin"], variable: "--font-karla", display: "swap" });
const spline = Spline_Sans_Mono({
  subsets: ["latin"],
  variable: "--font-spline",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const marketingFontVariables = `${shoulders.variable} ${karla.variable} ${spline.variable}`;
