import type { Metadata } from "next"
import { Noto_Sans_SC, Russo_One, ZCOOL_QingKe_HuangYou } from "next/font/google"
import "./globals.css"

const notoSansSC = Noto_Sans_SC({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-noto-sans-sc",
})

const russoOne = Russo_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-russo-one",
})

const qingKe = ZCOOL_QingKe_HuangYou({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-qingke",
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
      className={`${notoSansSC.variable} ${russoOne.variable} ${qingKe.variable} h-full antialiased`}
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
