/* NIGHTMARE.JS — Half-Metal / Half-Hip-Hop Telemetry & Cookie Indexing Placeholder */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("mathjs"));
  } else {
    factory(root.math);
  }
})(typeof self !== "undefined" ? self : this, function (math) {
  "use strict";

  const m = math || (typeof window !== "undefined" ? window.math : null);
  if (!m) {
    throw new Error("NIGHTMARE.JS requires mathjs to be loaded.");
  }

  // Four distinct Pi-derived harmonic functions
  function piHarmonicOne(seed) {
    return m.evaluate("sin(pi * x) + cos(pi / 4)", { x: seed });
  }

  function piHarmonicTwo(seed) {
    return m.evaluate("abs(tan(pi / 6)) * (pi + (x % 3))", { x: seed });
  }

  function piHarmonicThree(seed) {
    return m.evaluate("(pi ^ 2) / (1 + abs(sin(pi * x)))", { x: seed });
  }

  function piHarmonicFour(seed) {
    return m.evaluate("sqrt(pi) * cos(pi * x) + (pi / 2)", { x: seed });
  }

  function readCookiesSnapshot() {
    if (typeof document === "undefined" || !document.cookie) {
      return [];
    }
    return document.cookie
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((item) => {
        const eqIdx = item.indexOf("=");
        const name = eqIdx > -1 ? item.slice(0, eqIdx) : item;
        const val = eqIdx > -1 ? item.slice(eqIdx + 1) : "";
        return { name, length: val.length };
      });
  }

  function createNightmareCore(options = {}) {
    const config = {
      dcsCall: options.dcsCall || "025.431 .K255p-2026",
      lifeTarget: options.lifeTarget || "nexuslogistics.life",
      spaceSource: options.spaceSource || "nexuslogistics.space",
      alexandriaTarget: options.alexandriaTarget || "frionel-loveless.github.io/nexus-logistics/alexandria/",
      vibe: "HALF-METAL / HALF-HIP-HOP",
      purpose: "REST, RELAXATION & RECUPERATION FOR PROFESSIONALS & MUSICIAN FAMILIES",
      indexingRole: "PLACEHOLDER_FOR_GOOGLE_INDEXING"
    };

    // Single Math.js .rand function driven by the 4 Pi functions and cookie state
    function computePiDrivenRand(cookies) {
      const p1 = Number(piHarmonicOne(cookies.length + 1));
      const p2 = Number(piHarmonicTwo(cookies.length + 2));
      const p3 = Number(piHarmonicThree(cookies.length + 3));
      const p4 = Number(piHarmonicFour(cookies.length + 4));

      const piComposite = (p1 + p2 + p3 + p4) / 4;
      const normalizedSpan = Math.max(0.01, Math.abs(piComposite) % 10);
      const randVal = Number(m.evaluate("random(0, span)", { span: normalizedSpan }));

      return {
        piTerms: { p1, p2, p3, p4 },
        piComposite,
        randSample: randVal
      };
    }

    function monitorCookies() {
      const cookies = readCookiesSnapshot();
      const randSignal = computePiDrivenRand(cookies);
      return {
        status: config.indexingRole,
        dcsCall: config.dcsCall,
        timestamp: new Date().toISOString(),
        cookieCount: cookies.length,
        cookies,
        mathRand: randSignal,
        routeChain: {
          xpSf4Source: config.spaceSource,
          lifeReservoir: config.lifeTarget,
          syringeExtractionTarget: config.alexandriaTarget
        }
      };
    }

    // Syringe (needle) extractor: pulls XP SF4 state from .space -> .life -> frionel-loveless.github.io/nexus-logistics/alexandria/
    function syringeExtractXpSf4(xpPayload = {}) {
      const telemetry = monitorCookies();
      const needlePacket = {
        needleId: `NEEDLE-${Date.now()}`,
        fromSpace: config.spaceSource,
        viaLife: config.lifeTarget,
        toAlexandria: config.alexandriaTarget,
        dcsCall: config.dcsCall,
        xpSf4Extract: {
          classicShellTools: xpPayload.classicShellTools || ["calc.exe", "notepad.exe", "sndrec32.exe", "taskmgr.exe"],
          sf4Preset: xpPayload.sf4Preset || "SF4-RECUPERATION-DECK",
          recuperationMode: config.purpose,
          soundProfile: config.vibe
        },
        cookiePlaceholderSample: telemetry.mathRand.randSample
      };

      if (typeof window !== "undefined") {
        window.__NIGHTMARE_LAST_INJECTION__ = needlePacket;
        window.dispatchEvent(new CustomEvent("nightmare:syringe-extract", { detail: needlePacket }));
      }
      return needlePacket;
    }

    return {
      config,
      piHarmonicOne,
      piHarmonicTwo,
      piHarmonicThree,
      piHarmonicFour,
      monitorCookies,
      syringeExtractXpSf4
    };
  }

  const NightmareJS = {
    create: createNightmareCore
  };

  if (typeof window !== "undefined") {
    window.NightmareJS = NightmareJS;
  }
  if (typeof module === "object" && module.exports) {
    module.exports = NightmareJS;
  }
  return NightmareJS;
});