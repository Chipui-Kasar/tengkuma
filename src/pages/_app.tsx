import Footer from "@/components/footer/footer";
import Navigation from "@/components/navigation/navigation";
import "@/styles/globals.css";
import { motion, MotionConfig } from "framer-motion";
import type { AppProps } from "next/app";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { useEffect, useState } from "react";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"] });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"] });

export default function App({ Component, pageProps, router }: AppProps) {
  // The first page shows immediately; only later navigations fade in.
  const [hasLoaded, setHasLoaded] = useState(false);
  useEffect(() => setHasLoaded(true), []);

  return (
    <div className="app-container">
      <style jsx global>{`
        :root {
          --font-sans: ${archivo.style.fontFamily}, sans-serif;
          --font-mono: ${jetbrainsMono.style.fontFamily}, monospace;
        }
      `}</style>

      <a href="#content" className="skip-link">
        Skip to content
      </a>
      <Navigation />

      <MotionConfig reducedMotion="user">
        <motion.div
          id="content"
          className="page"
          key={router.asPath.split(/[?#]/)[0]}
          initial={hasLoaded ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
        >
          <Component {...pageProps} />
        </motion.div>
      </MotionConfig>

      <Footer />
    </div>
  );
}
