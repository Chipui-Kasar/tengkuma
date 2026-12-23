import Document, { Html, Head, Main, NextScript } from "next/document";

export default class MyDocument extends Document {
  render() {
    // Visitor tracking would record the admin page's contents, so it is left out.
    const isAdmin = this.props.__NEXT_DATA__.page.startsWith("/admin");
    return (
      <Html lang="en">
        <Head>
          {!isAdmin && (
            <>
              {/* Add the Google Analytics tracking code here */}
              <script
                async
                src="https://www.googletagmanager.com/gtag/js?G-GR39YFVD7T"
              ></script>
              <script
                dangerouslySetInnerHTML={{
                  __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());

                gtag('config', 'G-GR39YFVD7T');
              `,
                }}
              />
              <script
                dangerouslySetInnerHTML={{
                  __html: `
               <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1569774903364815"
     crossorigin="anonymous"></script>
              `,
                }}
              />

              <script
                dangerouslySetInnerHTML={{
                  __html: `
              (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "g1b83l5u7c");
            `,
                }}
              />
            </>
          )}
        </Head>
        <body>
          {/* Set the theme before first paint so the page never flashes */}
          <script
            dangerouslySetInnerHTML={{
              __html: `
              (function(){
                var saved=null;
                try{saved=localStorage.getItem("theme")}catch(e){}
                var dark=matchMedia("(prefers-color-scheme: dark)");
                function apply(){document.documentElement.dataset.theme=saved||(dark.matches?"dark":"light")}
                apply();
                dark.addEventListener("change",function(){
                  try{saved=localStorage.getItem("theme")}catch(e){}
                  apply();
                });
              })();
            `,
            }}
          />
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
