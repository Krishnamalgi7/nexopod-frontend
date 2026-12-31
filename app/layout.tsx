import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NexonPod",
  description:
    "Discover nearby stores, charge your phone, and use Pick Me Later with NexonPod.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* <div className="w-full bg-red-500 px-4 py-2 text-center text-sm font-light text-black">
          <span className="font-bold">TESTING ENVIRONMENT</span>
          {" — "}
          This website is currently under testing. Some features may not work as
          expected.
        </div> */}

        {children}
      </body>
    </html>
  );
}
