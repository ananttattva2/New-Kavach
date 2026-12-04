"use client";

import { ConfigProvider, type ThemeConfig } from "antd";

const theme: ThemeConfig = {
  token: {
    colorPrimary: "#4F46E5",
    colorInfo: "#4F46E5",
    colorSuccess: "#4F46E5",
    colorSuccessBg: "#EEF2FF",
    colorSuccessBgHover: "#E0E7FF",
    colorSuccessBorder: "#C7D2FE",
    colorSuccessBorderHover: "#A5B4FC",
    colorSuccessHover: "#6366F1",
    colorSuccessActive: "#4338CA",
    colorSuccessText: "#4F46E5",
    colorSuccessTextHover: "#6366F1",
    colorSuccessTextActive: "#4338CA",
    fontFamily: "var(--font-nunito), Nunito, sans-serif",
  },
};

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <ConfigProvider theme={theme}>{children}</ConfigProvider>;
}
