/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "qr-escalera-real.png",
    "revision": "4d6b9ef26d92ddebd4016718575a05f4"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "bc37120faae9af633c4ea1ff30db2f64"
  }, {
    "url": "pwa-512x512.png",
    "revision": "4120aa14090b9cb37d342d14e30acab8"
  }, {
    "url": "pwa-192x192.png",
    "revision": "2b55b80fdce4262c912bc752feec3f6e"
  }, {
    "url": "index.html",
    "revision": "ca5c39025a27c6301dbf1709e0db9e4f"
  }, {
    "url": "favicon.ico",
    "revision": "5945b13245eec68fd7989c6ef08af60b"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "b83508974fac151783964e0635bd481c"
  }, {
    "url": "stickers/sticker_uf.webp",
    "revision": "2039d588051f193bc3b2ef17570a3b23"
  }, {
    "url": "stickers/sticker_trofeo_oro.webp",
    "revision": "dbcd5d072de3ca2e2bd00c7a7983931a"
  }, {
    "url": "stickers/sticker_termo_mate.webp",
    "revision": "1bbe18d8a6138fc2ea7b4461370b7133"
  }, {
    "url": "stickers/sticker_suerte.webp",
    "revision": "b4db9cb0697dca59fe223e529c751725"
  }, {
    "url": "stickers/sticker_sota_guino.webp",
    "revision": "7c2085d743ed96827dd98b1b858c3c55"
  }, {
    "url": "stickers/sticker_sol_guino.webp",
    "revision": "9f61ce1aa6146ffac1bc9421af18ca5c"
  }, {
    "url": "stickers/sticker_risa.webp",
    "revision": "63c24ee5a1560e86a822bb5153e60aa8"
  }, {
    "url": "stickers/sticker_rey_lentes.webp",
    "revision": "8df58fe42f4f55fafda1b94828c15e7c"
  }, {
    "url": "stickers/sticker_reloj_corre.webp",
    "revision": "94aed1609bf6e41b62ee66301666f06f"
  }, {
    "url": "stickers/sticker_rayo_dorado.webp",
    "revision": "143e54842184532f167b31e5d83548ef"
  }, {
    "url": "stickers/sticker_pensando.webp",
    "revision": "cc7dd49b07d86c6585638a329ce7022b"
  }, {
    "url": "stickers/sticker_ojos_abiertos.webp",
    "revision": "9a9903f2921240230227354495779a4a"
  }, {
    "url": "stickers/sticker_mate.webp",
    "revision": "97caacdc089add903eeb0eb655736b0f"
  }, {
    "url": "stickers/sticker_llave_oro.webp",
    "revision": "34d5cc3dd0003fd456085d407cd7cf5f"
  }, {
    "url": "stickers/sticker_fuego.webp",
    "revision": "b8b144bc2bf17a978af69b53289f0fde"
  }, {
    "url": "stickers/sticker_espada_epica.webp",
    "revision": "ded630bf4ca952e8402e2a90d656d530"
  }, {
    "url": "stickers/sticker_empanada.webp",
    "revision": "4d7cfab8bb3c49118796d4e3948efd5d"
  }, {
    "url": "stickers/sticker_dormido.webp",
    "revision": "1c17aacfe7839b1d7eef18953bb51ccf"
  }, {
    "url": "stickers/sticker_diamante.webp",
    "revision": "6baed87a12985e5f6a95b538671c57bb"
  }, {
    "url": "stickers/sticker_diablito.webp",
    "revision": "0b5c18f6071503cfbf03ee99a4be5afb"
  }, {
    "url": "stickers/sticker_corona.webp",
    "revision": "85e23da201a0520afb07600459079397"
  }, {
    "url": "stickers/sticker_corazon_rojo.webp",
    "revision": "7213293400aca3603bfa59c455248883"
  }, {
    "url": "stickers/sticker_copa_real.webp",
    "revision": "e3df99f036337a50c67cd217991c19fb"
  }, {
    "url": "stickers/sticker_cohete.webp",
    "revision": "1cb8458c42bd04d915d01cfeecce0551"
  }, {
    "url": "stickers/sticker_choca.webp",
    "revision": "841ad92e6241a6a7e52c604790ec320b"
  }, {
    "url": "stickers/sticker_bravo.webp",
    "revision": "5720bbde166b096490086e3bea5e4084"
  }, {
    "url": "stickers/sticker_bombo.webp",
    "revision": "7f5bc8bedaa3f58d305e1da28b5bbfd2"
  }, {
    "url": "stickers/sticker_basto_poder.webp",
    "revision": "2d9aec597062a5eb56aa49da1cae5548"
  }, {
    "url": "stickers/sticker_bandera_sol.webp",
    "revision": "aa4b71d00a96fd2654993a882b3e41f9"
  }, {
    "url": "stickers/sticker_as_oros.webp",
    "revision": "6997115b5ef37ce63ccd1cc3ac39e31f"
  }, {
    "url": "stickers/sticker_aprobado.webp",
    "revision": "e4ac8421a3f6cf3f578a4e121b5d6598"
  }, {
    "url": "assets/web-qTiTt-gm.js",
    "revision": null
  }, {
    "url": "assets/web-nYRNWt1X.js",
    "revision": null
  }, {
    "url": "assets/vendor-react-Bd522TEW.js",
    "revision": null
  }, {
    "url": "assets/vendor-motion-oQXWb4Lk.js",
    "revision": null
  }, {
    "url": "assets/vendor-icons-B-Byk051.js",
    "revision": null
  }, {
    "url": "assets/vendor-firebase-C3iVpc3b.js",
    "revision": null
  }, {
    "url": "assets/vendor-charts-zhnXL0S_.js",
    "revision": null
  }, {
    "url": "assets/useFullscreen-UJqS-3Vw.js",
    "revision": null
  }, {
    "url": "assets/outfit-latin-800-normal-CQna6-G7.woff2",
    "revision": null
  }, {
    "url": "assets/outfit-latin-800-normal-BRHLSPcU.woff",
    "revision": null
  }, {
    "url": "assets/outfit-latin-700-normal-D4itBLBr.woff",
    "revision": null
  }, {
    "url": "assets/outfit-latin-700-normal-Cu9v6i1X.woff2",
    "revision": null
  }, {
    "url": "assets/outfit-latin-600-normal-BEfTtDA7.woff",
    "revision": null
  }, {
    "url": "assets/outfit-latin-600-normal-B7SfZ07L.woff2",
    "revision": null
  }, {
    "url": "assets/outfit-latin-500-normal-DKnIMDSk.woff2",
    "revision": null
  }, {
    "url": "assets/outfit-latin-500-normal-ClnHRwRh.woff",
    "revision": null
  }, {
    "url": "assets/outfit-latin-400-normal-DMwTpYkH.woff",
    "revision": null
  }, {
    "url": "assets/outfit-latin-400-normal-BGsTXAXT.woff2",
    "revision": null
  }, {
    "url": "assets/oros_9_royal_final_1797175400000-C5Xs_dK6.webp",
    "revision": null
  }, {
    "url": "assets/oros_8_royal_final_1797175400000-CU-YAoQM.webp",
    "revision": null
  }, {
    "url": "assets/oros_7_royal_final_1797175400000-BhPleHZv.webp",
    "revision": null
  }, {
    "url": "assets/oros_6_royal_final_1797175400000-D5ClgO8h.webp",
    "revision": null
  }, {
    "url": "assets/oros_5_royal_final_1797175400000-D__aj5-k.webp",
    "revision": null
  }, {
    "url": "assets/oros_4_royal_final_1797175400000-D3k26dOD.webp",
    "revision": null
  }, {
    "url": "assets/oros_3_royal_final_1797175400000-CM0rubjc.webp",
    "revision": null
  }, {
    "url": "assets/oros_2_royal_final_1797175400000-BpKv55P_.webp",
    "revision": null
  }, {
    "url": "assets/oros_1_royal_v6_1797174400000-CvHZRDgS.webp",
    "revision": null
  }, {
    "url": "assets/oros_12_royal_gold_1797179200000-oqABYAQq.webp",
    "revision": null
  }, {
    "url": "assets/oros_11_royal_gold_1797179200000-DNHz6o7z.webp",
    "revision": null
  }, {
    "url": "assets/oros_10_royal_gold_1797179200000-CRR-nIuU.webp",
    "revision": null
  }, {
    "url": "assets/index-GuUIi8nj.js",
    "revision": null
  }, {
    "url": "assets/index-B8yqNPC1.css",
    "revision": null
  }, {
    "url": "assets/espadas_9_marco1_1797181100000-CIttbFiX.webp",
    "revision": null
  }, {
    "url": "assets/espadas_8_marco1_1797181100000-Dc-U0U8s.webp",
    "revision": null
  }, {
    "url": "assets/espadas_7_marco1v2_1797181200000-BFFi8l3y.webp",
    "revision": null
  }, {
    "url": "assets/espadas_6_marco1v2_1797181200000-3yXHWG86.webp",
    "revision": null
  }, {
    "url": "assets/espadas_5_marco1v2_1797181200000-D8ulpSGn.webp",
    "revision": null
  }, {
    "url": "assets/espadas_4_marco1v2_1797181200000-Dh4nkscr.webp",
    "revision": null
  }, {
    "url": "assets/espadas_3_marco1_1797181100000-D5dxQey8.webp",
    "revision": null
  }, {
    "url": "assets/espadas_2_marco1v2_1797181200000-BxTkPBx0.webp",
    "revision": null
  }, {
    "url": "assets/espadas_1_as_1789002485685-BZeQyToQ.webp",
    "revision": null
  }, {
    "url": "assets/espadas_12_rey_1789055131469--6DZRK1K.webp",
    "revision": null
  }, {
    "url": "assets/espadas_11_marco1v3_1797181300000-B_UzE12e.webp",
    "revision": null
  }, {
    "url": "assets/espadas_10_marco1_1797181100000-WT3paHqy.webp",
    "revision": null
  }, {
    "url": "assets/escalera_argentina_crest_transparent-BtQordH0.webp",
    "revision": null
  }, {
    "url": "assets/copas_9_royal_v2-qXqTqErO.webp",
    "revision": null
  }, {
    "url": "assets/copas_8_royal_v2-DiAxIyxv.webp",
    "revision": null
  }, {
    "url": "assets/copas_7_royal_v2-D-CYLVnb.webp",
    "revision": null
  }, {
    "url": "assets/copas_6_marco8_1797182000000-x9v8DCk7.webp",
    "revision": null
  }, {
    "url": "assets/copas_5_marco8_1797182000000-lgmOJTcx.webp",
    "revision": null
  }, {
    "url": "assets/copas_4_marco8_1797182000000-C6uLvsJz.webp",
    "revision": null
  }, {
    "url": "assets/copas_3_marco8_1797182000000-CFrWOyPl.webp",
    "revision": null
  }, {
    "url": "assets/copas_2_marco8_1797182000000-DZifabsK.webp",
    "revision": null
  }, {
    "url": "assets/copas_1_marco8_1797182000000-D9qR-PB-.webp",
    "revision": null
  }, {
    "url": "assets/copas_12_rey_1789001020153--3g-NPT1.webp",
    "revision": null
  }, {
    "url": "assets/copas_11_marco8_1797182000000-C6O6rutp.webp",
    "revision": null
  }, {
    "url": "assets/copas_10_marco8_1797182000000-C_11cV3b.webp",
    "revision": null
  }, {
    "url": "assets/comodin_joker_master_1789089629070-ReXV356G.webp",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-900-normal-t_fSDEbn.woff",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-900-normal-BI3z7Tow.woff2",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-800-normal-CwkMVn6z.woff2",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-800-normal-69OYDlL6.woff",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-700-normal-Dkw14w9r.woff2",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-700-normal-C-gK7hA8.woff",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-600-normal-Dd5YO2UX.woff2",
    "revision": null
  }, {
    "url": "assets/cinzel-latin-600-normal-CH_LB4su.woff",
    "revision": null
  }, {
    "url": "assets/card_back_sol_de_mayo_1797351316895-DBNfJ8Pu.webp",
    "revision": null
  }, {
    "url": "assets/bastos_9_marco2v2_1797180200000-CAWg4m-k.webp",
    "revision": null
  }, {
    "url": "assets/bastos_8_marco2v2_1797180200000-B41NDMFW.webp",
    "revision": null
  }, {
    "url": "assets/bastos_7_marco2v5_1797180500000-C1rLgNrR.webp",
    "revision": null
  }, {
    "url": "assets/bastos_6_marco2v2_1797180200000-CxUnMhW0.webp",
    "revision": null
  }, {
    "url": "assets/bastos_5_marco2v2_1797180200000-l7hWJq0N.webp",
    "revision": null
  }, {
    "url": "assets/bastos_4_marco2v3_1797180300000-CUBk6CYe.webp",
    "revision": null
  }, {
    "url": "assets/bastos_3_marco2v3_1797180300000-BF0yEmzt.webp",
    "revision": null
  }, {
    "url": "assets/bastos_2_fiel_1789055871771-BpSOdUc6.webp",
    "revision": null
  }, {
    "url": "assets/bastos_1_as_1789055307216-5h72S5l2.webp",
    "revision": null
  }, {
    "url": "assets/bastos_12_marco2v2_1797180200000-vsMqR-Iu.webp",
    "revision": null
  }, {
    "url": "assets/bastos_11_marco2v2_1797180200000-DhmXPggr.webp",
    "revision": null
  }, {
    "url": "assets/bastos_10_marco2v2_1797180200000-Cx-ngJKn.webp",
    "revision": null
  }, {
    "url": "assets/argentina_escalera_bg_1789158919221-B6LK6K-F.webp",
    "revision": null
  }, {
    "url": "assets/TutorialModal-D4cA3rB2.js",
    "revision": null
  }, {
    "url": "assets/TournamentModal-BEI_11mq.js",
    "revision": null
  }, {
    "url": "assets/Table34PlayersModal-hdOm5ubB.js",
    "revision": null
  }, {
    "url": "assets/StatsModal-obyQPba6.js",
    "revision": null
  }, {
    "url": "assets/ShopModal-CcoAQULu.js",
    "revision": null
  }, {
    "url": "assets/ShareQRModal-CRELQbxf.js",
    "revision": null
  }, {
    "url": "assets/SettingsModal-BZ0YaRQ2.js",
    "revision": null
  }, {
    "url": "assets/RulesModal-Do9NQPJ_.js",
    "revision": null
  }, {
    "url": "assets/RoundEndModal-BdyxO9Ku.js",
    "revision": null
  }, {
    "url": "assets/NewGameModeModal-CeYHA6dB.js",
    "revision": null
  }, {
    "url": "assets/MultiplayerModal-Bkn7cDYc.js",
    "revision": null
  }, {
    "url": "assets/MultiplayerLobby-cW9uEcPO.js",
    "revision": null
  }, {
    "url": "assets/MultiplayerGameBoard-Dggu_ZI9.js",
    "revision": null
  }, {
    "url": "assets/GameEndModal-DI45JvZ6.js",
    "revision": null
  }, {
    "url": "assets/DeckPosterModal-BwhvT_w1.js",
    "revision": null
  }, {
    "url": "assets/CloudSyncModal-BwS_T4y3.js",
    "revision": null
  }, {
    "url": "assets/AvatarsConfig-CqVjEr8z.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "b83508974fac151783964e0635bd481c"
  }, {
    "url": "favicon.ico",
    "revision": "5945b13245eec68fd7989c6ef08af60b"
  }, {
    "url": "pwa-192x192.png",
    "revision": "2b55b80fdce4262c912bc752feec3f6e"
  }, {
    "url": "pwa-512x512.png",
    "revision": "4120aa14090b9cb37d342d14e30acab8"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "bc37120faae9af633c4ea1ff30db2f64"
  }, {
    "url": "manifest.webmanifest",
    "revision": "d1c589c5c042a9f29967f17470621fca"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//, /^\/ws\//]
  }));
  workbox.registerRoute(/\.(?:png|jpg|jpeg|webp|svg|ico|woff|woff2)$/i, new workbox.CacheFirst({
    "cacheName": "card-and-ui-assets",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 160,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/\.mp3$/i, new workbox.CacheFirst({
    "cacheName": "game-music-tracks",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 6,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
