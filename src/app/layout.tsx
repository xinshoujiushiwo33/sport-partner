import type { Metadata } from "next"
import { Noto_Sans_SC, Oswald } from "next/font/google"
import "./globals.css"

const notoSansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-sans-sc",
})

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-oswald",
})

export const metadata: Metadata = {
  title: "健身搭子 · 实时动作纠正",
  description:
    "用摄像头采集深蹲和肩上推举，在本地与标准动作对照，即时提示并保存训练记录。",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      className={`${notoSansSC.variable} ${oswald.variable} dark h-full antialiased`}
    >
      <head>
        <meta property="og:title" content="健身搭子" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="flex min-h-full flex-col overflow-x-hidden font-sans lg:h-full lg:overflow-hidden">{children}</body>
    </html>
  )
}
