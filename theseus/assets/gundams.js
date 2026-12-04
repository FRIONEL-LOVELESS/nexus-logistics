<script id="gundams-js-gadget">
(function () {
  "use strict";

  const CENTER_SPEC = {
    hostBlog: "frionel-loveless.github.io/nexus-logistics/alexandria/",
    venueName: "Multicultural Southeast U.S.A. Youth Welcome Visitors Center",
    totalSqFt: 140000,
    policy: "NO ONE ISN'T COUNTED",
    dcsCall: "025.431 .K255p-2026",
    zones: [
      { code: "Z1-SOUTH", name: "Appalachian & Piedmont Youth Commons", sqFt: 35000, metaphor: "Granite Switchback — deliberate climb before view" },
      { code: "Z2-DELTA", name: "Delta, Gulf & River Heritage Hall", sqFt: 35000, metaphor: "Levee & Ferry Crossing — slow current, clear bearing" },
      { code: "Z3-COAST", name: "Sea Islands, Atlantic & Afro-Caribbean Atrium", sqFt: 35000, metaphor: "Tidal Causeway — rhythmic return and renewal" },
      { code: "Z4-LEDGER", name: "Graduate Archive, Oral History & Trust Vault", sqFt: 35000, metaphor: "Cutter-Sanborn Reading Room — every name indexed" }
    ]
  };

  window.AlexandriaFrictionEngine = {
    spec: CENTER_SPEC,
    records: [],
    evaluateFriction: function (behavioralPauseSec, docFieldsComplete, totalDocFields) {
      const pauseScore = Math.min(40, Math.round((Number(behavioralPauseSec) || 0) * 4));
      const docRatio = totalDocFields > 0 ? (docFieldsComplete / totalDocFields) : 0;
      const docScore = Math.round(docRatio * 40);
      const metaphorScore = 20;
      return {
        totalFrictionIndex: pauseScore + docScore + metaphorScore,
        behavioralPauseSec: Number(behavioralPauseSec) || 0,
        documentationCompleteness: `${docFieldsComplete}/${totalDocFields}`,
        metaphoricalThreshold: "ACTIVE"
      };
    },
    registerYouthVisitor: function (entry) {
      const id = "SE-YOUTH-" + String(this.records.length + 1).padStart(4, "0");
      const record = {
        visitorId: id,
        timestamp: new Date().toISOString(),
        counted: true,
        dcsCall: CENTER_SPEC.dcsCall,
        zone: entry.zone,
        youthOrigin: entry.youthOrigin || "Southeast U.S.A.",
        reflectionNote: entry.reflectionNote || "",
        frictionAudit: entry.frictionAudit
      };
      this.records.push(record);
      return record;
    },
    exportGraduateManifest: function () {
      return JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Dataset",
        "name": CENTER_SPEC.venueName,
        "spatialCoverageSqFt": CENTER_SPEC.totalSqFt,
        "publisher": CENTER_SPEC.hostBlog,
        "identifier": CENTER_SPEC.dcsCall,
        "inclusionRule": CENTER_SPEC.policy,
        "totalCountedYouth": this.records.length,
        "records": this.records
      }, null, 2);
    }
  };
})();
</script>