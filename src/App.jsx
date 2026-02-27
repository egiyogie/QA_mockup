import { useState, useEffect, useCallback, useMemo, useReducer, useRef } from "react";

// ─────────────────────────────────────────────────────────────
// DESIGN SYSTEM & CONSTANTS
// ─────────────────────────────────────────────────────────────
const ROUTES = [
  { id: "pickling_raw",   label: "Pickling Raw",   abbr: "PKR", color: "#E8533A", bg: "rgba(232,83,58,0.08)",   icon: "🔥" },
  { id: "pickling_bonde", label: "Pickling Bonde", abbr: "PKB", color: "#D4A853", bg: "rgba(212,168,83,0.08)",  icon: "⚗️" },
  { id: "pickling_lime",  label: "Pickling Lime",  abbr: "PKL", color: "#6BBF8A", bg: "rgba(107,191,138,0.08)", icon: "🌿" },
  { id: "annealing",      label: "Annealing",      abbr: "ANN", color: "#5B9BD5", bg: "rgba(91,155,213,0.08)",  icon: "♨️" },
  { id: "drawing",        label: "Drawing",         abbr: "DRW", color: "#A78BFA", bg: "rgba(167,139,250,0.08)", icon: "🔩" },
];

const DIMENSION_PARAMS = {
  pickling_raw: [
    { key: "thickness",        label: "Thickness",        unit: "mm",   min: 0.1, max: 10,    nominal: 2.5,   tolerance: 0.05 },
    { key: "width",            label: "Width",            unit: "mm",   min: 50,  max: 2000,  nominal: 1000,  tolerance: 2    },
    { key: "coil_weight",      label: "Coil Weight",      unit: "kg",   min: 100, max: 30000, nominal: 10000, tolerance: 50   },
    { key: "surface_roughness",label: "Surface Ra",       unit: "µm",   min: 0.1, max: 5,     nominal: 1.6,   tolerance: 0.2  },
  ],
  pickling_bonde: [
    { key: "thickness",        label: "Thickness",        unit: "mm",   min: 0.1, max: 10,   nominal: 2.4, tolerance: 0.05 },
    { key: "width",            label: "Width",            unit: "mm",   min: 50,  max: 2000, nominal: 1000,tolerance: 2    },
    { key: "coating_weight",   label: "Coating Weight",   unit: "g/m²", min: 1,   max: 20,   nominal: 8,   tolerance: 1    },
    { key: "ph_level",         label: "pH Level",         unit: "",     min: 1,   max: 14,   nominal: 6.5, tolerance: 0.5  },
  ],
  pickling_lime: [
    { key: "thickness",        label: "Thickness",        unit: "mm",   min: 0.1, max: 10,   nominal: 2.4, tolerance: 0.05 },
    { key: "width",            label: "Width",            unit: "mm",   min: 50,  max: 2000, nominal: 1000,tolerance: 2    },
    { key: "lime_concentration",label:"Lime Conc.",       unit: "%",    min: 0.1, max: 5,    nominal: 2.0, tolerance: 0.2  },
    { key: "moisture_content", label: "Moisture",         unit: "%",    min: 0,   max: 10,   nominal: 0.5, tolerance: 0.1  },
  ],
  annealing: [
    { key: "thickness",        label: "Thickness",        unit: "mm",  min: 0.1, max: 10,   nominal: 2.3, tolerance: 0.05 },
    { key: "hardness_hv",      label: "Hardness",         unit: "HV",  min: 50,  max: 400,  nominal: 150, tolerance: 10   },
    { key: "tensile_strength", label: "Tensile Strength", unit: "MPa", min: 100, max: 1500, nominal: 400, tolerance: 20   },
    { key: "yield_strength",   label: "Yield Strength",   unit: "MPa", min: 50,  max: 1200, nominal: 250, tolerance: 15   },
  ],
  drawing: [
    { key: "outer_diameter",   label: "Outer Diameter",   unit: "mm",  min: 1,   max: 500,  nominal: 50,  tolerance: 0.1  },
    { key: "inner_diameter",   label: "Inner Diameter",   unit: "mm",  min: 0.5, max: 490,  nominal: 45,  tolerance: 0.1  },
    { key: "wall_thickness",   label: "Wall Thickness",   unit: "mm",  min: 0.1, max: 50,   nominal: 2.5, tolerance: 0.05 },
    { key: "elongation",       label: "Elongation",       unit: "%",   min: 1,   max: 60,   nominal: 25,  tolerance: 2    },
  ],
};

const CHEMICAL_PARAMS = {
  pickling_raw: [
    { key: "carbon",    label: "Carbon C",     unit: "%",   min: 0.001, max: 2.0,  nominal: 0.08, tolerance: 0.005 },
    { key: "manganese", label: "Manganese Mn", unit: "%",   min: 0.01,  max: 2.0,  nominal: 0.45, tolerance: 0.05  },
    { key: "silicon",   label: "Silicon Si",   unit: "%",   min: 0.001, max: 1.0,  nominal: 0.03, tolerance: 0.01  },
    { key: "sulfur",    label: "Sulfur S",     unit: "%",   min: 0.0001,max: 0.05, nominal: 0.015,tolerance: 0.005 },
  ],
  pickling_bonde: [
    { key: "phosphorus",    label: "Phosphorus P",    unit: "%",    min: 0.001, max: 0.1, nominal: 0.02, tolerance: 0.005 },
    { key: "chromium",      label: "Chromium Cr",     unit: "%",    min: 0,     max: 20,  nominal: 0.1,  tolerance: 0.02  },
    { key: "zinc_phosphate",label: "Zinc Phosphate",  unit: "g/m²", min: 1,     max: 25,  nominal: 10,   tolerance: 1     },
  ],
  pickling_lime: [
    { key: "calcium_content",label: "Calcium Ca",    unit: "%",   min: 0.001, max: 5,   nominal: 0.5, tolerance: 0.05 },
    { key: "magnesium",      label: "Magnesium Mg",  unit: "%",   min: 0.001, max: 2,   nominal: 0.1, tolerance: 0.01 },
    { key: "chloride",       label: "Chloride Cl",   unit: "ppm", min: 0,     max: 500, nominal: 50,  tolerance: 10   },
  ],
  annealing: [
    { key: "carbon",   label: "Carbon C",   unit: "%",  min: 0.001, max: 2.0, nominal: 0.08, tolerance: 0.005 },
    { key: "nitrogen", label: "Nitrogen N", unit: "ppm",min: 1,     max: 200, nominal: 40,   tolerance: 5     },
    { key: "hydrogen", label: "Hydrogen H", unit: "ppm",min: 0.1,   max: 10,  nominal: 1.5,  tolerance: 0.3   },
  ],
  drawing: [
    { key: "carbon",    label: "Carbon C",     unit: "%", min: 0.001, max: 2.0, nominal: 0.08, tolerance: 0.005 },
    { key: "manganese", label: "Manganese Mn", unit: "%", min: 0.01,  max: 2.0, nominal: 0.45, tolerance: 0.05  },
    { key: "copper",    label: "Copper Cu",    unit: "%", min: 0,     max: 0.5, nominal: 0.05, tolerance: 0.01  },
    { key: "nickel",    label: "Nickel Ni",    unit: "%", min: 0,     max: 10,  nominal: 0.1,  tolerance: 0.02  },
  ],
};

// ─────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────
let _idCounter = 0;
const generateQCId = (routeId) => {
  const r = ROUTES.find(x => x.id === routeId);
  _idCounter++;
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  const seq = String(_idCounter).padStart(4, "0");
  return `QC-${r.abbr}-${ts}-${seq}`;
};

const computeJudgment = (params, defs) => {
  let passCount = 0, warnCount = 0, failCount = 0, missingCount = 0;
  const details = {};
  defs.forEach(def => {
    const v = parseFloat(params[def.key]);
    if (isNaN(v)) { details[def.key] = { status: "MISSING", dev: null, val: null }; missingCount++; return; }
    const dev = Math.abs(v - def.nominal);
    if (dev <= def.tolerance)      { details[def.key] = { status: "PASS", dev, val: v }; passCount++; }
    else if (dev <= def.tolerance * 2) { details[def.key] = { status: "WARN", dev, val: v }; warnCount++; }
    else                           { details[def.key] = { status: "FAIL", dev, val: v }; failCount++; }
  });
  const verdict = failCount > 0 ? "REJECT" : (warnCount > 0 || missingCount > 0) ? "CONDITIONAL" : "ACCEPT";
  return { details, verdict, passCount, warnCount, failCount, missingCount, total: defs.length };
};

const fmt = (v, digits = 4) => v == null ? "—" : parseFloat(v).toFixed(digits);

// ─────────────────────────────────────────────────────────────
// MOCK DATA STORE (per-route)
// ─────────────────────────────────────────────────────────────
const STORE = {};
ROUTES.forEach(r => { STORE[r.id] = []; });

// Seed records
const VERDICTS = ["ACCEPT", "REJECT", "CONDITIONAL"];
const OPS = ["Ahmad Fauzi", "Budi Santoso", "Citra Wahyu", "Dian Pratama"];
ROUTES.forEach((route, ri) => {
  for (let i = 0; i < 12; i++) {
    STORE[route.id].push({
      id: generateQCId(route.id),
      route: route.id,
      coilLength: 45 + Math.floor(Math.random() * 15),
      operator: OPS[(ri + i) % 4],
      timestamp: new Date(Date.now() - (ri * 12 + i) * 3600000 * 3).toISOString(),
      verdict: VERDICTS[(ri + i) % 3],
      dimParams: {}, chemParams: {},
      notes: i % 4 === 0 ? "Edge surface deviation noted" : "",
      status: i % 6 === 0 ? "PENDING" : "CLOSED",
    });
  }
});

// ─────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────
const USERS = [
  { id: "u1", email: "qc@steel.com",    password: "steel123", name: "Ahmad Fauzi",   role: "QC Inspector", av: "AF" },
  { id: "u2", email: "admin@steel.com", password: "admin123", name: "Budi Santoso",  role: "QC Manager",   av: "BS" },
];

const authReducer = (s, a) => {
  switch (a.type) {
    case "START":   return { ...s, loading: true, error: null };
    case "OK":      return { loading: false, user: a.user, error: null, mode: "app" };
    case "FAIL":    return { ...s, loading: false, error: a.error };
    case "RECOVER": return { ...s, loading: false, recovered: true };
    case "LOGOUT":  return { loading: false, user: null, error: null, mode: "login" };
    case "SETMODE": return { ...s, mode: a.mode, error: null };
    default: return s;
  }
};

// ─────────────────────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Syne:wght@400;500;600;700;800&display=swap');

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  /* ── LIGHT THEME PALETTE ── */
  --bg:    #F4F6F9;
  --bg2:   #FFFFFF;
  --bg3:   #F0F2F6;
  --bg4:   #E6EAF0;
  --border:  #E2E6ED;
  --border2: #CDD3DC;
  --txt:   #1A202C;
  --txt2:  #5A6578;
  --txt3:  #9AAABB;
  --accent:#C9402B;
  --accent2:#E05040;
  --green: #1A8F57;
  --yellow:#B07010;
  --red:   #C93030;
  --blue:  #1D6FC4;
  --mono:'IBM Plex Mono',monospace; --sans:'Syne',sans-serif;
  --r:6px; --r2:10px; --r3:16px;
  --shadow:0 2px 12px rgba(0,0,0,.08), 0 1px 3px rgba(0,0,0,.06);
  --shadow2:0 8px 32px rgba(0,0,0,.12);
}

html,body{height:100%;margin:0;padding:0}
#root{height:100%;font-family:var(--sans);background:var(--bg);color:var(--txt);font-size:14px}

/* LAYOUT */
.shell{display:flex;height:100vh;overflow:hidden}
.sidebar{
  width:64px;background:var(--bg2);
  border-right:1px solid var(--border);
  display:flex;flex-direction:column;align-items:center;
  padding:16px 0;gap:4px;flex-shrink:0;
  box-shadow:1px 0 0 var(--border);
}
.sidebar-logo{
  width:36px;height:36px;background:var(--accent);border-radius:8px;
  display:flex;align-items:center;justify-content:center;
  font-size:18px;margin-bottom:12px;
  box-shadow:0 2px 8px rgba(201,64,43,.3);
}
.sb-btn{
  width:44px;height:44px;border-radius:var(--r2);border:none;
  background:none;cursor:pointer;display:flex;align-items:center;
  justify-content:center;font-size:18px;color:var(--txt3);
  transition:all .15s;position:relative;
}
.sb-btn:hover{background:var(--bg3);color:var(--txt2)}
.sb-btn.active{background:rgba(201,64,43,.1);color:var(--accent)}
.sb-btn .sb-tip{
  position:absolute;left:54px;
  background:var(--txt);color:#fff;
  font-size:11px;font-family:var(--mono);white-space:nowrap;
  padding:4px 10px;border-radius:4px;
  pointer-events:none;opacity:0;transition:opacity .15s;z-index:999;
}
.sb-btn:hover .sb-tip{opacity:1}
.sb-sep{width:32px;height:1px;background:var(--border);margin:8px 0}
.sb-av{
  width:36px;height:36px;border-radius:50%;background:var(--accent);
  display:flex;align-items:center;justify-content:center;
  font-size:11px;font-weight:700;font-family:var(--mono);
  margin-top:auto;cursor:pointer;transition:opacity .15s;color:#fff;
}
.sb-av:hover{opacity:.8}

.content{flex:1;display:flex;flex-direction:column;overflow:hidden}

/* TOP ROUTE TABS */
.route-tabs{
  display:flex;align-items:stretch;
  background:var(--bg2);border-bottom:1px solid var(--border);
  overflow-x:auto;flex-shrink:0;
}
.route-tabs::-webkit-scrollbar{height:0}
.route-tab{
  display:flex;align-items:center;gap:9px;padding:0 22px;height:52px;
  cursor:pointer;font-size:13px;font-weight:600;color:var(--txt3);
  border-bottom:2px solid transparent;white-space:nowrap;
  transition:all .15s;position:relative;flex-shrink:0;
}
.route-tab:hover{color:var(--txt2);background:var(--bg3)}
.route-tab.active{color:var(--txt);border-bottom-color:var(--accent);background:var(--bg)}
.route-tab .tab-icon{font-size:16px}
.route-tab .tab-abbr{
  font-family:var(--mono);font-size:10px;background:var(--bg4);
  border-radius:3px;padding:1px 5px;letter-spacing:.05em;color:var(--txt2);
}
.route-tab.active .tab-abbr{background:rgba(201,64,43,.12);color:var(--accent)}
.route-tab .tab-count{
  width:18px;height:18px;border-radius:50%;background:var(--bg4);
  font-size:10px;font-family:var(--mono);display:flex;
  align-items:center;justify-content:center;color:var(--txt3);
}
.route-tab.active .tab-count{background:rgba(201,64,43,.12);color:var(--accent)}

/* INNER TABS */
.inner-tabs{
  display:flex;align-items:center;gap:2px;padding:0 24px;
  background:var(--bg2);border-bottom:1px solid var(--border);flex-shrink:0;
}
.inner-tab{
  padding:12px 16px;cursor:pointer;font-size:12.5px;font-weight:600;
  color:var(--txt3);border-bottom:2px solid transparent;
  margin-bottom:-1px;transition:all .15s;display:flex;align-items:center;gap:7px;
}
.inner-tab:hover{color:var(--txt2)}
.inner-tab.active{color:var(--accent);border-bottom-color:var(--accent)}

.page-body{flex:1;overflow-y:auto;padding:24px;background:var(--bg)}

/* CARDS */
.card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r2);box-shadow:var(--shadow)}
.card-hd{padding:16px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:12px}
.card-title{font-size:13.5px;font-weight:700;color:var(--txt)}
.card-body{padding:20px}

/* PROCESS STEPS BAR */
.step-rail{display:flex;align-items:center;padding:0 0 24px}
.step-circle{
  width:32px;height:32px;border-radius:50%;border:2px solid var(--border2);
  display:flex;align-items:center;justify-content:center;
  font-size:11px;font-weight:700;font-family:var(--mono);
  color:var(--txt3);background:var(--bg3);transition:all .2s;cursor:default;
}
.step-circle.done{background:var(--green);border-color:var(--green);color:#fff}
.step-circle.active{
  border-color:var(--accent);color:var(--accent);
  background:rgba(201,64,43,.08);
  box-shadow:0 0 0 3px rgba(201,64,43,.12);
}
.step-name{font-size:11.5px;font-weight:600;color:var(--txt3)}
.step-name.active{color:var(--accent)}
.step-name.done{color:var(--txt2)}
.step-connector{flex:1;height:2px;background:var(--border2);margin:0 10px}
.step-connector.done{background:var(--green)}

/* FORM */
.fg{margin-bottom:16px}
.fl{
  display:block;font-size:11px;font-weight:700;color:var(--txt2);
  margin-bottom:6px;text-transform:uppercase;
  letter-spacing:.06em;font-family:var(--mono);
}
.fi{
  width:100%;padding:9px 13px;background:var(--bg2);
  border:1.5px solid var(--border2);border-radius:var(--r);
  color:var(--txt);font-size:13.5px;font-family:var(--sans);
  outline:none;transition:border-color .15s;
}
.fi:focus{border-color:var(--accent);background:#fff}
.fi.err{border-color:var(--red)}
.fi::placeholder{color:var(--txt3)}
.fe{font-size:11.5px;color:var(--red);margin-top:4px}
.fh{font-size:11px;color:var(--txt3);margin-top:4px;font-family:var(--mono)}
.fsel{
  width:100%;padding:9px 13px;background:var(--bg2);
  border:1.5px solid var(--border2);border-radius:var(--r);
  color:var(--txt);font-size:13.5px;appearance:none;
  cursor:pointer;outline:none;font-family:var(--sans);
}
.fsel:focus{border-color:var(--accent)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}

/* PARAM CARDS */
.param-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.param-card{
  background:var(--bg2);border:1.5px solid var(--border);
  border-radius:var(--r2);padding:14px;
  box-shadow:0 1px 4px rgba(0,0,0,.05);
}
.param-card.pass{border-left:4px solid var(--green)}
.param-card.warn{border-left:4px solid var(--yellow)}
.param-card.fail{border-left:4px solid var(--red)}
.param-card.miss{border-left:4px solid var(--txt3)}
.param-label{font-size:11px;color:var(--txt2);margin-bottom:8px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;font-family:var(--mono)}
.param-bar-bg{height:4px;background:var(--border2);border-radius:2px;margin:8px 0 4px;overflow:hidden}
.param-bar{height:100%;border-radius:2px;transition:width .3s}
.param-nominal{font-size:10.5px;color:var(--txt3);font-family:var(--mono)}

/* VERDICT */
.verdict-hero{border-radius:var(--r2);padding:24px;text-align:center;border:2px solid}
.verdict-hero.ACCEPT{background:#F0FBF5;border-color:rgba(26,143,87,.35)}
.verdict-hero.REJECT{background:#FEF2F2;border-color:rgba(201,48,48,.35)}
.verdict-hero.CONDITIONAL{background:#FFFBEB;border-color:rgba(176,112,16,.35)}
.verdict-word{font-size:36px;font-weight:800;font-family:var(--mono);letter-spacing:.15em}
.verdict-word.ACCEPT{color:var(--green)}
.verdict-word.REJECT{color:var(--red)}
.verdict-word.CONDITIONAL{color:var(--yellow)}

/* BUTTONS */
.btn{
  display:inline-flex;align-items:center;gap:7px;padding:9px 18px;
  border-radius:var(--r);font-size:13px;font-weight:700;cursor:pointer;
  border:none;font-family:var(--sans);transition:all .15s;
}
.btn-primary{background:var(--accent);color:#fff;box-shadow:0 2px 6px rgba(201,64,43,.25)}
.btn-primary:hover{background:var(--accent2);box-shadow:0 4px 12px rgba(201,64,43,.3)}
.btn-secondary{background:var(--bg3);color:var(--txt);border:1.5px solid var(--border2)}
.btn-secondary:hover{background:var(--bg4)}
.btn-ghost{background:none;color:var(--txt2);border:1px solid transparent}
.btn-ghost:hover{background:var(--bg3);color:var(--txt)}
.btn-danger{background:#FEF2F2;color:var(--red);border:1.5px solid rgba(201,48,48,.3)}
.btn-danger:hover{background:#FEE2E2}
.btn-sm{padding:6px 11px;font-size:11.5px}
.btn-xs{padding:4px 9px;font-size:11px}
.btn:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}

/* BADGES */
.badge{
  display:inline-flex;align-items:center;padding:2px 8px;
  border-radius:20px;font-size:10.5px;font-weight:700;
  font-family:var(--mono);letter-spacing:.04em;
}
.b-accept{background:#DCFCE7;color:#166534;border:1px solid #BBF7D0}
.b-reject{background:#FEE2E2;color:#991B1B;border:1px solid #FECACA}
.b-conditional{background:#FEF9C3;color:#854D0E;border:1px solid #FEF08A}
.b-pass{background:#DCFCE7;color:#166534}
.b-fail{background:#FEE2E2;color:#991B1B}
.b-warn{background:#FEF9C3;color:#854D0E}
.b-missing{background:var(--bg4);color:var(--txt3);border:1px solid var(--border2)}
.b-closed{background:#DCFCE7;color:#166534}
.b-pending{background:#DBEAFE;color:#1E40AF}

/* TABLE */
.tbl-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th{
  padding:9px 14px;text-align:left;font-size:10.5px;font-weight:700;
  letter-spacing:.08em;text-transform:uppercase;color:var(--txt2);
  border-bottom:2px solid var(--border);font-family:var(--mono);
  white-space:nowrap;background:var(--bg3);
}
td{padding:10px 14px;border-bottom:1px solid var(--border);vertical-align:middle}
tr:last-child td{border-bottom:none}
tbody tr{transition:background .1s;cursor:pointer}
tbody tr:hover td{background:var(--bg3)}
.sort-th{cursor:pointer;user-select:none;display:inline-flex;align-items:center;gap:4px}
.sort-th:hover{color:var(--txt)}

/* SEARCH / FILTER BAR */
.filter-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.search-wrap{position:relative;flex:1;min-width:180px}
.search-wrap .si{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--txt3);font-size:13px;pointer-events:none}
.search-wrap .fi{padding-left:33px}

/* PAGINATION */
.pagination{display:flex;align-items:center;justify-content:center;gap:6px;padding:14px 20px;border-top:1px solid var(--border)}
.pg-btn{
  width:30px;height:30px;border-radius:var(--r);
  border:1.5px solid var(--border2);background:var(--bg2);
  color:var(--txt2);font-size:12px;font-family:var(--mono);
  cursor:pointer;display:flex;align-items:center;justify-content:center;
  transition:all .15s;
}
.pg-btn:hover{border-color:var(--accent);color:var(--accent)}
.pg-btn.active{background:var(--accent);border-color:var(--accent);color:#fff}
.pg-btn:disabled{opacity:.3;cursor:not-allowed}

/* ALERTS */
.alert{padding:11px 15px;border-radius:var(--r);font-size:12.5px;border:1px solid;line-height:1.5}
.a-info{background:#EFF6FF;border-color:#BFDBFE;color:#1E40AF}
.a-success{background:#F0FBF5;border-color:#BBF7D0;color:#166534}
.a-error{background:#FEF2F2;border-color:#FECACA;color:#991B1B}
.a-warn{background:#FFFBEB;border-color:#FEF08A;color:#854D0E}

/* STATS MINI */
.stat-row{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
.stat-mini{
  background:var(--bg2);border:1px solid var(--border);
  border-radius:var(--r2);padding:16px 18px;
  box-shadow:var(--shadow);
}
.stat-val{font-size:26px;font-weight:800;font-family:var(--mono);line-height:1;margin-bottom:4px}
.stat-lbl{font-size:11px;color:var(--txt2);font-weight:600;text-transform:uppercase;letter-spacing:.05em}

/* ID CHIP */
.id-chip{
  font-family:var(--mono);font-size:10.5px;
  background:var(--bg3);border:1.5px solid var(--border2);
  border-radius:4px;padding:2px 8px;color:var(--txt2);white-space:nowrap;
}

/* COIL BADGE */
.coil-chip{
  display:inline-flex;align-items:center;gap:5px;
  font-family:var(--mono);font-size:11px;
  background:rgba(201,64,43,.08);border:1px solid rgba(201,64,43,.2);
  border-radius:4px;padding:3px 9px;color:var(--accent);
}

/* STEP CONTENT ANIM */
.step-content{animation:fadeIn .2s ease}
@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}

/* MODAL */
.modal-overlay{
  position:fixed;inset:0;background:rgba(15,20,30,.45);
  z-index:500;display:flex;align-items:center;justify-content:center;padding:20px;
}
.modal-box{
  background:var(--bg2);border:1px solid var(--border);
  border-radius:var(--r3);width:580px;max-width:100%;
  max-height:85vh;overflow-y:auto;box-shadow:var(--shadow2);
}

/* TOAST */
.toast-stack{position:fixed;bottom:24px;right:24px;z-index:999;display:flex;flex-direction:column;gap:8px}
.toast{
  background:#fff;border:1px solid var(--border);
  border-radius:var(--r2);padding:12px 16px;font-size:13px;
  display:flex;align-items:center;gap:10px;
  box-shadow:var(--shadow2);animation:toastIn .2s ease;min-width:260px;
  color:var(--txt);
}
.toast-ok{border-left:3px solid var(--green)}
.toast-err{border-left:3px solid var(--red)}
@keyframes toastIn{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:translateX(0)}}

/* SPINNER */
.spin{
  width:16px;height:16px;border:2px solid var(--border2);
  border-top-color:var(--accent);border-radius:50%;
  animation:rot .55s linear infinite;display:inline-block;
}
@keyframes rot{to{transform:rotate(360deg)}}

/* EMPTY */
.empty{text-align:center;padding:52px 20px}
.empty-ico{font-size:42px;margin-bottom:14px;opacity:.35}
.empty-ttl{font-size:16px;font-weight:700;margin-bottom:7px;color:var(--txt)}
.empty-sub{font-size:13px;color:var(--txt2)}

/* ── AUTH PAGE — FIXED CENTERING ── */
.auth-shell{
  width:100vw;height:100vh;
  display:flex;align-items:center;justify-content:center;
  background:var(--bg);
  position:fixed;top:0;left:0;
  overflow-y:auto;
}
.auth-pattern{
  position:fixed;top:0;left:0;right:0;bottom:0;
  background-image:
    linear-gradient(var(--border) 1px, transparent 1px),
    linear-gradient(90deg, var(--border) 1px, transparent 1px);
  background-size:48px 48px;
  pointer-events:none;
  z-index:0;
}
.auth-blob{
  position:fixed;
  width:500px;height:500px;border-radius:50%;
  background:radial-gradient(circle, rgba(201,64,43,.07) 0%, transparent 70%);
  top:50%;left:50%;transform:translate(-50%,-60%);
  pointer-events:none;z-index:0;
}
.auth-card{
  background:#fff;
  border:1.5px solid var(--border);
  border-radius:20px;
  padding:44px 40px;
  width:440px;
  max-width:calc(100vw - 32px);
  position:relative;z-index:1;
  box-shadow:0 4px 24px rgba(0,0,0,.08), 0 1px 4px rgba(0,0,0,.06);
  margin:24px auto;
}
.auth-logo-row{display:flex;align-items:center;gap:11px;margin-bottom:32px}
.auth-logo-icon{
  width:38px;height:38px;background:var(--accent);border-radius:9px;
  display:flex;align-items:center;justify-content:center;font-size:19px;
  box-shadow:0 2px 8px rgba(201,64,43,.3);
}
.auth-logo-text{font-family:var(--mono);font-size:12px;font-weight:700;letter-spacing:.15em;color:var(--accent)}
.auth-h1{font-size:26px;font-weight:800;margin-bottom:6px;color:var(--txt)}
.auth-sub{font-size:13px;color:var(--txt2);margin-bottom:28px;line-height:1.55}
.auth-link{color:var(--accent);cursor:pointer;font-weight:700}
.auth-link:hover{text-decoration:underline}
.auth-row{display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;color:var(--txt2);margin-top:18px}
.auth-divider{text-align:center;color:var(--txt3);font-size:11px;margin:16px 0;font-family:var(--mono)}
.demo-hint{
  background:#F0F7FF;border:1.5px solid #BFDBFE;
  border-radius:var(--r);padding:11px 14px;
  font-size:11.5px;color:#1E40AF;
  margin-top:16px;line-height:1.8;font-family:var(--mono);
}

/* MISC */
.mono{font-family:var(--mono)!important}
.dim{color:var(--txt2)}
.accent{color:var(--accent)}
.green{color:var(--green)}
.red{color:var(--red)}
.yellow{color:var(--yellow)}
.flex{display:flex}
.items-center{align-items:center}
.gap6{gap:6px}.gap10{gap:10px}.gap14{gap:14px}.gap20{gap:20px}
.jb{justify-content:space-between}
.ml-auto{margin-left:auto}
.w-full{width:100%}
.mb8{margin-bottom:8px}.mb12{margin-bottom:12px}
.mb16{margin-bottom:16px}.mb20{margin-bottom:20px}.mb24{margin-bottom:24px}
.mt8{margin-top:8px}.mt12{margin-top:12px}
.mt16{margin-top:16px}.mt20{margin-top:20px}
.sep{border:none;border-top:1px solid var(--border);margin:20px 0}
.route-dot{width:8px;height:8px;border-radius:50%;display:inline-block;flex-shrink:0}

@media(max-width:700px){
  .grid2,.grid3,.stat-row,.param-grid{grid-template-columns:1fr}
  .auth-card{padding:28px 20px}
}
`;

// ─────────────────────────────────────────────────────────────
// SMALL COMPONENTS
// ─────────────────────────────────────────────────────────────
const Spinner = () => <span className="spin" />;

const Toast = ({ toasts, remove }) => (
  <div className="toast-stack">
    {toasts.map(t => (
      <div key={t.id} className={`toast toast-${t.type}`} onClick={() => remove(t.id)} style={{ cursor: "pointer" }}>
        <span>{t.type === "ok" ? "✓" : "✗"}</span>
        <span style={{ flex: 1 }}>{t.msg}</span>
        <span style={{ color: "var(--txt3)", fontSize: 11 }}>✕</span>
      </div>
    ))}
  </div>
);

const useToasts = () => {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type = "ok") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);
  const remove = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), []);
  return { toasts, push, remove };
};

const Empty = ({ icon = "📋", title, sub, cta }) => (
  <div className="empty">
    <div className="empty-ico">{icon}</div>
    <div className="empty-ttl">{title}</div>
    <div className="empty-sub">{sub}</div>
    {cta && <div style={{ marginTop: 16 }}>{cta}</div>}
  </div>
);

const verdictClass = v => v === "ACCEPT" ? "b-accept" : v === "REJECT" ? "b-reject" : v === "CONDITIONAL" ? "b-conditional" : "b-missing";
const statusClass  = s => s === "CLOSED" ? "b-closed" : "b-pending";

// ─────────────────────────────────────────────────────────────
// AUTH MODULE
// ─────────────────────────────────────────────────────────────
const AuthPage = ({ onAuth }) => {
  const [state, dispatch] = useReducer(authReducer, { loading: false, user: null, error: null, mode: "login" });
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ email: "", password: "", name: "", confirm: "" });
  const [errs, setErrs] = useState({});

  const setField = k => e => setF(prev => ({ ...prev, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!f.email || !/\S+@\S+\.\S+/.test(f.email)) e.email = "Valid email required";
    if (mode !== "recover" && f.password.length < 6) e.password = "Min 6 characters";
    if (mode === "register") {
      if (!f.name.trim()) e.name = "Name required";
      if (f.password !== f.confirm) e.confirm = "Passwords don't match";
    }
    setErrs(e); return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate()) return;
    dispatch({ type: "START" });
    await new Promise(r => setTimeout(r, 700));
    if (mode === "recover") { dispatch({ type: "RECOVER" }); return; }
    if (mode === "login") {
      const user = USERS.find(u => u.email === f.email && u.password === f.password);
      if (user) { dispatch({ type: "OK", user }); onAuth(user); }
      else dispatch({ type: "FAIL", error: "Invalid credentials" });
    } else {
      const user = { id: "u" + Date.now(), email: f.email, password: f.password, name: f.name, role: "QC Inspector", av: f.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) };
      USERS.push(user);
      dispatch({ type: "OK", user }); onAuth(user);
    }
  };

  if (state.recovered) return (
    <div className="auth-shell">
      <div className="auth-pattern" /><div className="auth-blob" />
      <div className="auth-card">
        <div className="auth-logo-row"><div className="auth-logo-icon">⚙</div><div className="auth-logo-text">QC SHOPFLOOR</div></div>
        <div className="auth-h1">Email sent ✓</div>
        <div className="auth-sub">Recovery link dispatched to <strong>{f.email}</strong></div>
        <div className="alert a-success mb16">Check your inbox for password reset instructions.</div>
        <button className="btn btn-secondary w-full" onClick={() => { setMode("login"); }}>← Back to Login</button>
      </div>
    </div>
  );

  return (
    <div className="auth-shell">
      <div className="auth-pattern" /><div className="auth-blob" />
      <div className="auth-card">
        <div className="auth-logo-row"><div className="auth-logo-icon">⚙</div><div className="auth-logo-text">QC SHOPFLOOR SYS</div></div>
        <div className="auth-h1">{mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Reset password"}</div>
        <div className="auth-sub">{mode === "login" ? "Mockup the production QC management system" : mode === "register" ? "Register as a QC operator or inspector" : "Enter your email to receive a recovery link"}</div>
        {state.error && <div className="alert a-error mb16">{state.error}</div>}
        {mode === "register" && (
          <div className="fg">
            <label className="fl">Full Name</label>
            <input className={`fi ${errs.name ? "err" : ""}`} placeholder="Ahmad Fauzi" value={f.name} onChange={setField("name")} />
            {errs.name && <div className="fe">{errs.name}</div>}
          </div>
        )}
        <div className="fg">
          <label className="fl">Email Address</label>
          <input className={`fi ${errs.email ? "err" : ""}`} type="email" placeholder="qc@steel.com" value={f.email} onChange={setField("email")} />
          {errs.email && <div className="fe">{errs.email}</div>}
        </div>
        {mode !== "recover" && (
          <div className="fg">
            <div className="flex items-center jb mb8">
              <label className="fl" style={{ margin: 0 }}>Password</label>
              {mode === "login" && <span className="auth-link" style={{ fontSize: 12 }} onClick={() => setMode("recover")}>Forgot?</span>}
            </div>
            <input className={`fi ${errs.password ? "err" : ""}`} type="password" placeholder="••••••••" value={f.password} onChange={setField("password")} />
            {errs.password && <div className="fe">{errs.password}</div>}
          </div>
        )}
        {mode === "register" && (
          <div className="fg">
            <label className="fl">Confirm Password</label>
            <input className={`fi ${errs.confirm ? "err" : ""}`} type="password" placeholder="••••••••" value={f.confirm} onChange={setField("confirm")} />
            {errs.confirm && <div className="fe">{errs.confirm}</div>}
          </div>
        )}
        <button className="btn btn-primary w-full" style={{ marginTop: 6 }} onClick={submit} disabled={state.loading}>
          {state.loading ? <Spinner /> : mode === "login" ? "Sign In →" : mode === "register" ? "Create Account →" : "Send Recovery Email →"}
        </button>
        <div className="auth-divider">— or —</div>
        <div className="auth-row">
          {mode === "login" ? <><span>No account?</span><span className="auth-link" onClick={() => setMode("register")}>Register</span></> :
           mode === "register" ? <><span>Have an account?</span><span className="auth-link" onClick={() => setMode("login")}>Sign in</span></> :
           <span className="auth-link" onClick={() => setMode("login")}>← Back to login</span>}
        </div>
        {mode === "login" && (
          <div className="demo-hint">
            egi@2026<br />
            for login :<br />
            qc@steel.com / steel123<br />
            admin@steel.com / admin123
          </div>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// FORM STEPS CONFIG
// ─────────────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Coil Info" },
  { id: 2, label: "Dimensions" },
  { id: 3, label: "Chemistry" },
  { id: 4, label: "Judgment" },
  { id: 5, label: "Confirm" },
];

// ─────────────────────────────────────────────────────────────
// LIVE PARAM INPUT CARD (used in step 2 + 3)
// ─────────────────────────────────────────────────────────────
const ParamInputCard = ({ def, value, onChange, errKey, errors }) => {
  const v = parseFloat(value);
  const hasVal = !isNaN(v);
  const dev = hasVal ? Math.abs(v - def.nominal) : null;
  const status = !hasVal ? "miss" : dev <= def.tolerance ? "pass" : dev <= def.tolerance * 2 ? "warn" : "fail";
  const barPct = hasVal ? Math.min(100, (dev / (def.tolerance * 4)) * 100) : 0;
  const barColor = { pass: "var(--green)", warn: "var(--yellow)", fail: "var(--red)", miss: "var(--txt3)" }[status];

  return (
    <div className={`param-card ${status}`}>
      <div className="param-label">{def.label} {def.unit && <span style={{ color: "var(--txt3)" }}>({def.unit})</span>}</div>
      <input
        type="number" step="any"
        className={`fi ${errors[errKey] ? "err" : ""}`}
        style={{ marginBottom: 6 }}
        placeholder={`Nom: ${def.nominal}`}
        value={value || ""}
        onChange={e => onChange(def.key, e.target.value)}
      />
      {errors[errKey] && <div className="fe" style={{ marginBottom: 4 }}>{errors[errKey]}</div>}
      <div className="param-bar-bg"><div className="param-bar" style={{ width: `${barPct}%`, background: barColor }} /></div>
      <div className="param-nominal">nom {def.nominal} ± {def.tolerance} | [{def.min}, {def.max}]</div>
      {hasVal && (
        <div className="flex items-center gap6" style={{ marginTop: 6 }}>
          <span className={`badge b-${status}`}>{status.toUpperCase()}</span>
          <span style={{ fontSize: 10.5, color: "var(--txt3)", fontFamily: "var(--mono)" }}>dev {dev?.toFixed(4)}</span>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// JUDGMENT PANEL (step 4 – read-only computed)
// ─────────────────────────────────────────────────────────────
const JudgmentPanel = ({ dimJ, chemJ, verdict, routeInfo }) => {
  const scoreBar = (j) => {
    const pct = (j.passCount / j.total) * 100;
    return <div style={{ height: 6, background: "var(--border2)", borderRadius: 3, overflow: "hidden", marginTop: 4 }}>
      <div style={{ width: `${pct}%`, height: "100%", background: "var(--green)", borderRadius: 3 }} />
    </div>;
  };

  return (
    <div className="step-content">
      {/* Overall verdict */}
      <div className={`verdict-hero ${verdict}`} style={{ marginBottom: 22 }}>
        <div style={{ fontFamily: "var(--mono)", fontSize: 11, letterSpacing: ".12em", color: "var(--txt2)", marginBottom: 8 }}>OVERALL QC VERDICT</div>
        <div className={`verdict-word ${verdict}`}>{verdict}</div>
        <div style={{ fontSize: 12.5, color: "var(--txt2)", marginTop: 10 }}>
          Dimensional: {dimJ.passCount}/{dimJ.total} pass &nbsp;•&nbsp; Chemical: {chemJ.passCount}/{chemJ.total} pass
        </div>
      </div>

      <div className="grid2" style={{ gap: 18 }}>
        {/* Dimensional */}
        <div>
          <div className="flex items-center gap6 mb12">
            <span style={{ fontSize: 16 }}>📐</span>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Dimensional</span>
            <span className={`badge b-${dimJ.verdict.toLowerCase().replace("conditional","warn").replace("accept","pass").replace("reject","fail")}`}>{dimJ.verdict}</span>
          </div>
          {scoreBar(dimJ)}
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            {Object.entries(dimJ.details).map(([k, r]) => (
              <div key={k} style={{ background: "var(--bg3)", borderRadius: "var(--r)", padding: "8px 12px", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1, fontSize: 12, color: "var(--txt2)" }}>{k.replace(/_/g," ")}</span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 12, fontWeight: 600, minWidth: 60, textAlign: "right" }}>{r.val ?? "—"}</span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 10.5, color: "var(--txt3)", minWidth: 60, textAlign: "right" }}>{r.dev != null ? "±"+r.dev.toFixed(4) : "—"}</span>
                <span className={`badge b-${r.status.toLowerCase()}`}>{r.status}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Chemical */}
        <div>
          <div className="flex items-center gap6 mb12">
            <span style={{ fontSize: 16 }}>🧪</span>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Chemical</span>
            <span className={`badge b-${chemJ.verdict.toLowerCase().replace("conditional","warn").replace("accept","pass").replace("reject","fail")}`}>{chemJ.verdict}</span>
          </div>
          {scoreBar(chemJ)}
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            {Object.entries(chemJ.details).map(([k, r]) => (
              <div key={k} style={{ background: "var(--bg3)", borderRadius: "var(--r)", padding: "8px 12px", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ flex: 1, fontSize: 12, color: "var(--txt2)" }}>{k.replace(/_/g," ")}</span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 12, fontWeight: 600, minWidth: 60, textAlign: "right" }}>{r.val ?? "—"}</span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 10.5, color: "var(--txt3)", minWidth: 60, textAlign: "right" }}>{r.dev != null ? "±"+r.dev.toFixed(4) : "—"}</span>
                <span className={`badge b-${r.status.toLowerCase()}`}>{r.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// MULTI-STEP QC FORM
// ─────────────────────────────────────────────────────────────
const QCFormPanel = ({ routeInfo, user, onSaved, toast }) => {
  const dimDefs = DIMENSION_PARAMS[routeInfo.id] || [];
  const chemDefs = CHEMICAL_PARAMS[routeInfo.id] || [];

  const [step, setStep] = useState(1);
  const [qcId]  = useState(() => generateQCId(routeInfo.id));
  const [coilLen, setCoilLen]     = useState(50);
  const [operator, setOperator]   = useState(user.name);
  const [notes, setNotes]         = useState("");
  const [dimVals, setDimVals]     = useState({});
  const [chemVals, setChemVals]   = useState({});
  const [errors, setErrors]       = useState({});
  const [saving, setSaving]       = useState(false);
  const [saved, setSaved]         = useState(false);

  const setDim  = (k, v) => setDimVals(prev => ({ ...prev, [k]: v }));
  const setChem = (k, v) => setChemVals(prev => ({ ...prev, [k]: v }));

  const dimJ  = useMemo(() => computeJudgment(dimVals, dimDefs),  [dimVals, dimDefs]);
  const chemJ = useMemo(() => computeJudgment(chemVals, chemDefs), [chemVals, chemDefs]);
  const verdict = useMemo(() => {
    if (dimJ.verdict === "REJECT" || chemJ.verdict === "REJECT") return "REJECT";
    if (dimJ.verdict === "CONDITIONAL" || chemJ.verdict === "CONDITIONAL") return "CONDITIONAL";
    return "ACCEPT";
  }, [dimJ, chemJ]);

  const validate = () => {
    const e = {};
    if (step === 1) {
      if (!operator.trim()) e.operator = "Required";
      if (coilLen < 30 || coilLen > 150) e.coilLen = "Must be 30–150 cm (QC min: ±50 cm)";
    }
    if (step === 2) {
      dimDefs.forEach(d => {
        const v = parseFloat(dimVals[d.key]);
        if (isNaN(v)) e[`dim_${d.key}`] = "Required";
        else if (v < d.min || v > d.max) e[`dim_${d.key}`] = `${d.min}–${d.max} ${d.unit}`;
      });
    }
    if (step === 3) {
      chemDefs.forEach(d => {
        const v = parseFloat(chemVals[d.key]);
        if (isNaN(v)) e[`chem_${d.key}`] = "Required";
        else if (v < d.min || v > d.max) e[`chem_${d.key}`] = `${d.min}–${d.max} ${d.unit}`;
      });
    }
    setErrors(e); return !Object.keys(e).length;
  };

  const next = () => { if (validate()) setStep(s => s + 1); };
  const back = () => setStep(s => s - 1);

  const save = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 800));
    const rec = {
      id: qcId, route: routeInfo.id,
      coilLength: coilLen, operator, notes,
      timestamp: new Date().toISOString(),
      verdict, dimParams: dimVals, chemParams: chemVals,
      status: "CLOSED",
    };
    STORE[routeInfo.id].unshift(rec);
    setSaving(false); setSaved(true);
    toast("QC record saved: " + qcId, "ok");
    onSaved();
  };

  if (saved) return (
    <div className="step-content" style={{ textAlign: "center", padding: "40px 20px" }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
      <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Record Saved</div>
      <div className="id-chip" style={{ fontSize: 13, padding: "6px 14px", display: "inline-block", marginBottom: 20 }}>{qcId}</div>
      <div className={`verdict-hero ${verdict}`} style={{ maxWidth: 280, margin: "0 auto 24px" }}>
        <div className={`verdict-word ${verdict}`} style={{ fontSize: 24 }}>{verdict}</div>
      </div>
      <button className="btn btn-primary" onClick={() => window.location.reload()}>New Inspection</button>
    </div>
  );

  return (
    <div>
      {/* Step Rail */}
      <div className="step-rail">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center" style={{ flex: i < STEPS.length - 1 ? "1" : "0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className={`step-circle ${step > s.id ? "done" : step === s.id ? "active" : ""}`}>
                {step > s.id ? "✓" : s.id}
              </div>
              <span className={`step-name ${step > s.id ? "done" : step === s.id ? "active" : ""}`}>{s.label}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`step-connector ${step > s.id ? "done" : ""}`} />}
          </div>
        ))}
      </div>

      {/* QC ID + coil chip header */}
      <div className="flex items-center gap10 mb20">
        <span className="id-chip" style={{ fontSize: 12 }}>{qcId}</span>
        <span className="coil-chip">⊙ {coilLen} cm sample</span>
        <span style={{ fontSize: 11.5, color: "var(--txt3)" }}>Step {step}/5 • {routeInfo.label}</span>
      </div>

      {/* STEP 1 — Coil Info */}
      {step === 1 && (
        <div className="step-content">
          <div className="alert a-info mb16">
            QC minimum coil sample requirement: <strong>±50 cm</strong>. Record the exact sample length taken from the coil for this inspection.
          </div>
          <div className="grid2">
            <div className="fg">
              <label className="fl">Coil Sample Length (cm) *</label>
              <input type="number" className={`fi ${errors.coilLen ? "err" : ""}`} value={coilLen} min={30} max={150} onChange={e => setCoilLen(+e.target.value)} />
              {errors.coilLen ? <div className="fe">{errors.coilLen}</div> : <div className="fh">QC standard: min ±50 cm</div>}
              {/* Live coil length bar */}
              <div style={{ height: 4, background: "var(--border2)", borderRadius: 2, marginTop: 8, overflow: "hidden" }}>
                <div style={{ width: `${Math.min(100, (coilLen / 120) * 100)}%`, height: "100%", background: coilLen >= 45 ? "var(--green)" : "var(--red)", borderRadius: 2, transition: "width .3s, background .3s" }} />
              </div>
            </div>
            <div className="fg">
              <label className="fl">QC Operator *</label>
              <input className={`fi ${errors.operator ? "err" : ""}`} value={operator} onChange={e => setOperator(e.target.value)} />
              {errors.operator && <div className="fe">{errors.operator}</div>}
            </div>
          </div>
          <div className="fg">
            <label className="fl">Notes / Visual Observations</label>
            <textarea className="fi" rows={3} style={{ resize: "vertical" }} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Surface condition, edge quality, incoming coil anomalies…" />
          </div>
          <div className="alert a-info mt8">
            <strong>{routeInfo.icon} {routeInfo.label}</strong> — {dimDefs.length} dimensional params + {chemDefs.length} chemical/material params to assess.
          </div>
        </div>
      )}

      {/* STEP 2 — Dimensions */}
      {step === 2 && (
        <div className="step-content">
          <div className="alert a-info mb16">Enter dimensional measurements. Values are evaluated against nominal ± tolerance in real time.</div>
          <div className="param-grid">
            {dimDefs.map(def => (
              <ParamInputCard key={def.key} def={def} value={dimVals[def.key]} onChange={setDim} errKey={`dim_${def.key}`} errors={errors} />
            ))}
          </div>
          {dimJ.failCount > 0 && <div className="alert a-error mt16">{dimJ.failCount} parameter(s) out of spec — review before proceeding.</div>}
        </div>
      )}

      {/* STEP 3 — Chemistry */}
      {step === 3 && (
        <div className="step-content">
          <div className="alert a-info mb16">Enter chemical / material composition results from lab analysis.</div>
          <div className="param-grid">
            {chemDefs.map(def => (
              <ParamInputCard key={def.key} def={def} value={chemVals[def.key]} onChange={setChem} errKey={`chem_${def.key}`} errors={errors} />
            ))}
          </div>
        </div>
      )}

      {/* STEP 4 — Real-time Judgment */}
      {step === 4 && (
        <JudgmentPanel dimJ={dimJ} chemJ={chemJ} verdict={verdict} routeInfo={routeInfo} />
      )}

      {/* STEP 5 — Confirm */}
      {step === 5 && (
        <div className="step-content">
          <div className="alert a-info mb20">Review all parameters before submitting. This action creates a permanent QC record.</div>
          <div className="grid2">
            <div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "var(--txt2)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, fontFamily: "var(--mono)" }}>QC Record ID</div>
                <span className="id-chip" style={{ fontSize: 12, padding: "4px 12px" }}>{qcId}</span>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "var(--txt2)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, fontFamily: "var(--mono)" }}>Process Route</div>
                <div className="flex items-center gap6">
                  <span className="route-dot" style={{ background: routeInfo.color }} />
                  <span style={{ fontWeight: 600 }}>{routeInfo.label}</span>
                </div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "var(--txt2)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, fontFamily: "var(--mono)" }}>Coil Sample</div>
                <span className="coil-chip">⊙ {coilLen} cm</span>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "var(--txt2)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, fontFamily: "var(--mono)" }}>Operator</div>
                <div>{operator}</div>
              </div>
              {notes && <div>
                <div style={{ fontSize: 11, color: "var(--txt2)", marginBottom: 4, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, fontFamily: "var(--mono)" }}>Notes</div>
                <div style={{ fontSize: 12.5, color: "var(--txt2)", fontStyle: "italic" }}>{notes}</div>
              </div>}
            </div>
            <div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "var(--txt2)", marginBottom: 8, textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 700, fontFamily: "var(--mono)" }}>Final Verdict</div>
                <div className={`verdict-hero ${verdict}`} style={{ padding: 16 }}>
                  <div className={`verdict-word ${verdict}`} style={{ fontSize: 24 }}>{verdict}</div>
                </div>
              </div>
              <div className="flex items-center gap10 mb8">
                <span className={`badge b-${dimJ.verdict.toLowerCase().replace("conditional","warn").replace("accept","pass").replace("reject","fail")}`}>Dim: {dimJ.passCount}/{dimJ.total}</span>
                <span className={`badge b-${chemJ.verdict.toLowerCase().replace("conditional","warn").replace("accept","pass").replace("reject","fail")}`}>Chem: {chemJ.passCount}/{chemJ.total}</span>
              </div>
              <div style={{ fontSize: 12, color: "var(--txt3)", fontFamily: "var(--mono)" }}>{new Date().toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      {/* Footer nav */}
      <hr className="sep" />
      <div className="flex items-center jb">
        <button className="btn btn-secondary" onClick={back} disabled={step === 1}>← Back</button>
        <div className="flex items-center gap6">
          {/* Live judgment mini-badges (steps 2-4) */}
          {step >= 2 && step <= 4 && (
            <div className="flex items-center gap6">
              <span className={`badge b-${dimJ.verdict.toLowerCase().replace("conditional","warn").replace("accept","pass").replace("reject","fail")}`}>Dim {dimJ.passCount}/{dimJ.total}</span>
              <span className={`badge b-${chemJ.verdict.toLowerCase().replace("conditional","warn").replace("accept","pass").replace("reject","fail")}`}>Chem {chemJ.passCount}/{chemJ.total}</span>
            </div>
          )}
          {step < 5
            ? <button className="btn btn-primary" onClick={next}>Next →</button>
            : <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? <><Spinner /> Saving…</> : "💾 Submit Record"}</button>
          }
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// RECORDS TABLE (faceted search + pagination per route)
// ─────────────────────────────────────────────────────────────
const RecordsPanel = ({ routeId, onToast, refreshKey }) => {
  const [search, setSearch]       = useState("");
  const [fVerdict, setFVerdict]   = useState("");
  const [fStatus, setFStatus]     = useState("");
  const [sortKey, setSortKey]     = useState("timestamp");
  const [sortDir, setSortDir]     = useState("desc");
  const [page, setPage]           = useState(1);
  const PER = 8;
  const [selected, setSelected]   = useState(null);

  const records = STORE[routeId];

  const filtered = useMemo(() => {
    let r = [...records];
    if (search) r = r.filter(x => x.id.toLowerCase().includes(search.toLowerCase()) || x.operator.toLowerCase().includes(search.toLowerCase()));
    if (fVerdict) r = r.filter(x => x.verdict === fVerdict);
    if (fStatus)  r = r.filter(x => x.status === fStatus);
    r.sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      return sortDir === "asc" ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });
    return r;
  }, [records, search, fVerdict, fStatus, sortKey, sortDir, refreshKey]);

  const pages = Math.ceil(filtered.length / PER);
  const paged = filtered.slice((page - 1) * PER, page * PER);

  const doSort = k => {
    if (k === sortKey) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(k); setSortDir("desc"); }
    setPage(1);
  };
  const SortArrow = ({ k }) => (
    <span className={`sort-th ${sortKey === k ? "accent" : "dim"}`} onClick={() => doSort(k)} style={{ cursor: "pointer", fontSize: 11, marginLeft: 4 }}>
      {sortKey === k ? (sortDir === "asc" ? "↑" : "↓") : "⇅"}
    </span>
  );

  const del = (id) => {
    const idx = STORE[routeId].findIndex(r => r.id === id);
    if (idx > -1) STORE[routeId].splice(idx, 1);
    setSelected(null);
    onToast("Record deleted", "ok");
  };

  // Stats
  const total = records.length;
  const acc = records.filter(r => r.verdict === "ACCEPT").length;
  const rej = records.filter(r => r.verdict === "REJECT").length;
  const con = records.filter(r => r.verdict === "CONDITIONAL").length;
  const passRate = total ? Math.round((acc / total) * 100) : 0;

  return (
    <div>
      {/* Mini stats */}
      <div className="stat-row">
        <div className="stat-mini">
          <div className="stat-val mono">{total}</div>
          <div className="stat-lbl">Total</div>
        </div>
        <div className="stat-mini">
          <div className="stat-val mono green">{passRate}%</div>
          <div className="stat-lbl">Pass Rate</div>
        </div>
        <div className="stat-mini">
          <div className="stat-val mono red">{rej}</div>
          <div className="stat-lbl">Rejected</div>
        </div>
        <div className="stat-mini">
          <div className="stat-val mono yellow">{con}</div>
          <div className="stat-lbl">Conditional</div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="filter-bar">
        <div className="search-wrap">
          <span className="si">🔍</span>
          <input className="fi" placeholder="Search by ID or operator…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="fsel" style={{ width: 148 }} value={fVerdict} onChange={e => { setFVerdict(e.target.value); setPage(1); }}>
          <option value="">All Verdicts</option>
          <option value="ACCEPT">Accept</option>
          <option value="REJECT">Reject</option>
          <option value="CONDITIONAL">Conditional</option>
        </select>
        <select className="fsel" style={{ width: 140 }} value={fStatus} onChange={e => { setFStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="CLOSED">Closed</option>
          <option value="PENDING">Pending</option>
        </select>
        <div style={{ fontSize: 11.5, color: "var(--txt2)", fontFamily: "var(--mono)", marginLeft: "auto" }}>
          {filtered.length} records
        </div>
      </div>

      <div className="card">
        {paged.length === 0 ? (
          <Empty icon="📋" title="No records found" sub="Adjust filters or start a new QC inspection" />
        ) : (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>QC ID <SortArrow k="id" /></th>
                  <th>Coil</th>
                  <th>Operator <SortArrow k="operator" /></th>
                  <th>Verdict</th>
                  <th>Status</th>
                  <th>Date <SortArrow k="timestamp" /></th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {paged.map(r => (
                  <tr key={r.id} onClick={() => setSelected(r)}>
                    <td><span className="id-chip">{r.id}</span></td>
                    <td><span className="coil-chip" style={{ fontSize: 10.5 }}>⊙ {r.coilLength} cm</span></td>
                    <td style={{ fontSize: 12.5 }}>{r.operator}</td>
                    <td><span className={`badge ${verdictClass(r.verdict)}`}>{r.verdict}</span></td>
                    <td><span className={`badge ${statusClass(r.status)}`}>{r.status}</span></td>
                    <td style={{ fontSize: 11, color: "var(--txt2)", fontFamily: "var(--mono)" }}>{new Date(r.timestamp).toLocaleDateString()}</td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-xs btn-danger" onClick={() => del(r.id)}>🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="pagination">
            <button className="pg-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} className={`pg-btn ${page === i + 1 ? "active" : ""}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
            ))}
            <button className="pg-btn" onClick={() => setPage(p => p + 1)} disabled={page === pages}>›</button>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="card-hd">
              <span className="route-dot" style={{ background: ROUTES.find(r => r.id === routeId)?.color, width: 12, height: 12 }} />
              <div>
                <div className="card-title mono" style={{ fontSize: 13 }}>{selected.id}</div>
                <div style={{ fontSize: 11, color: "var(--txt2)" }}>{ROUTES.find(r => r.id === routeId)?.label}</div>
              </div>
              <span className={`badge ${verdictClass(selected.verdict)}`} style={{ marginLeft: "auto" }}>{selected.verdict}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="card-body">
              <div className="grid2 mb16">
                <div><div className="fl">Operator</div><div>{selected.operator}</div></div>
                <div><div className="fl">Coil Sample</div><span className="coil-chip" style={{ fontSize: 11 }}>⊙ {selected.coilLength} cm</span></div>
                <div><div className="fl">Date</div><div style={{ fontSize: 12, fontFamily: "var(--mono)" }}>{new Date(selected.timestamp).toLocaleString()}</div></div>
                <div><div className="fl">Status</div><span className={`badge ${statusClass(selected.status)}`}>{selected.status}</span></div>
              </div>
              {selected.notes && <div className="alert a-info mb16" style={{ fontSize: 12 }}>{selected.notes}</div>}
              {Object.keys(selected.dimParams).length > 0 && (
                <>
                  <div style={{ fontWeight: 700, fontSize: 11, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".07em", marginBottom: 8, fontFamily: "var(--mono)" }}>Dimensional</div>
                  {Object.entries(selected.dimParams).map(([k, v]) => (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--border)", fontSize: 12.5 }}>
                      <span style={{ color: "var(--txt2)" }}>{k.replace(/_/g, " ")}</span>
                      <span className="mono">{v}</span>
                    </div>
                  ))}
                </>
              )}
              <div className="flex items-center gap10 mt16">
                <button className="btn btn-danger" onClick={() => del(selected.id)}>Delete Record</button>
                <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// ROUTE PAGE — combines form + records with inner tabs
// ─────────────────────────────────────────────────────────────
const RoutePage = ({ routeInfo, user, toast }) => {
  const [innerTab, setInnerTab] = useState("new");
  const [refreshKey, setRefreshKey] = useState(0);

  const onSaved = () => {
    setRefreshKey(k => k + 1);
    setInnerTab("records");
  };

  const recordCount = STORE[routeInfo.id].length;

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, overflow: "hidden" }}>
      {/* Inner tabs */}
      <div className="inner-tabs">
        <div className={`inner-tab ${innerTab === "new" ? "active" : ""}`} onClick={() => setInnerTab("new")}>
          <span>➕</span> New Inspection
        </div>
        <div className={`inner-tab ${innerTab === "records" ? "active" : ""}`} onClick={() => setInnerTab("records")}>
          <span>📋</span> Records
          <span style={{ background: "var(--bg4)", borderRadius: 10, padding: "1px 7px", fontSize: 10.5, fontFamily: "var(--mono)", color: "var(--txt3)", marginLeft: 2 }}>
            {STORE[routeInfo.id].length}
          </span>
        </div>
      </div>

      {/* Page content */}
      <div className="page-body">
        {/* Route header */}
        <div className="flex items-center gap14 mb20" style={{ paddingBottom: 18, borderBottom: "1px solid var(--border)" }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: routeInfo.bg, border: `1px solid ${routeInfo.color}33`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>
            {routeInfo.icon}
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1 }}>{routeInfo.label}</div>
            <div style={{ fontSize: 12, color: "var(--txt2)", marginTop: 3 }}>
              Route code: <span className="mono" style={{ color: routeInfo.color }}>{routeInfo.abbr}</span>
              &nbsp;•&nbsp; {DIMENSION_PARAMS[routeInfo.id]?.length} dim params + {CHEMICAL_PARAMS[routeInfo.id]?.length} chem params
            </div>
          </div>
          <div className="ml-auto coil-chip">⊙ Min Sample: ±50 cm</div>
        </div>

        {innerTab === "new" && (
          <div className="card">
            <div className="card-hd">
              <span style={{ fontSize: 16 }}>🔬</span>
              <div className="card-title">QC Inspection Form</div>
              <span className="id-chip" style={{ marginLeft: "auto" }}>Auto-ID on init</span>
            </div>
            <div className="card-body">
              <QCFormPanel key={refreshKey} routeInfo={routeInfo} user={user} onSaved={onSaved} toast={toast} />
            </div>
          </div>
        )}

        {innerTab === "records" && (
          <RecordsPanel routeId={routeInfo.id} onToast={toast} refreshKey={refreshKey} />
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// DASHBOARD TAB
// ─────────────────────────────────────────────────────────────
const DashboardPage = () => {
  const allRecords = ROUTES.flatMap(r => STORE[r.id]);
  const total = allRecords.length;
  const acc = allRecords.filter(r => r.verdict === "ACCEPT").length;
  const rej = allRecords.filter(r => r.verdict === "REJECT").length;
  const con = allRecords.filter(r => r.verdict === "CONDITIONAL").length;
  const passRate = total ? Math.round((acc / total) * 100) : 0;

  const conic = total ? `conic-gradient(
    var(--green) 0% ${(acc/total)*100}%,
    var(--yellow) ${(acc/total)*100}% ${((acc+con)/total)*100}%,
    var(--red) ${((acc+con)/total)*100}% 100%
  )` : "var(--border2)";

  return (
    <div className="page-body">
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 22 }}>
        {[
          { val: total, lbl: "Total Inspections", color: "var(--txt)", delta: "All routes" },
          { val: `${passRate}%`, lbl: "Pass Rate",         color: "var(--green)", delta: `${acc} accepted` },
          { val: rej,  lbl: "Rejected",           color: "var(--red)", delta: `${total ? Math.round((rej/total)*100) : 0}% of total` },
          { val: con,  lbl: "Conditional",         color: "var(--yellow)", delta: "Pending review" },
        ].map((s, i) => (
          <div key={i} className="stat-mini">
            <div className="stat-val mono" style={{ color: s.color }}>{s.val}</div>
            <div className="stat-lbl">{s.lbl}</div>
            <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 5 }}>{s.delta}</div>
          </div>
        ))}
      </div>

      <div className="grid2" style={{ gap: 18, marginBottom: 20 }}>
        {/* Route bar chart */}
        <div className="card">
          <div className="card-hd"><span className="card-title">Inspections by Route</span></div>
          <div className="card-body">
            {ROUTES.map(r => {
              const cnt = STORE[r.id].length;
              const max = Math.max(...ROUTES.map(x => STORE[x.id].length), 1);
              const pct = (cnt / max) * 100;
              return (
                <div key={r.id} className="flex items-center gap10 mb8">
                  <div style={{ width: 60, fontSize: 11, fontFamily: "var(--mono)", color: "var(--txt2)", flexShrink: 0 }}>{r.abbr}</div>
                  <div style={{ flex: 1, height: 8, background: "var(--border2)", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: r.color, borderRadius: 4 }} />
                  </div>
                  <div style={{ width: 28, fontSize: 12, fontFamily: "var(--mono)", fontWeight: 700, textAlign: "right", color: r.color }}>{cnt}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Donut */}
        <div className="card">
          <div className="card-hd"><span className="card-title">Verdict Distribution</span></div>
          <div className="card-body flex items-center gap20">
            <div style={{ position: "relative", width: 96, height: 96, flexShrink: 0 }}>
              <div style={{ width: 96, height: 96, borderRadius: "50%", background: conic }} />
              <div style={{ position: "absolute", inset: 14, borderRadius: "50%", background: "#fff" }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--mono)", fontSize: 15, fontWeight: 700 }}>{passRate}%</div>
            </div>
            <div style={{ flex: 1 }}>
              {[{ l: "Accept", v: acc, c: "var(--green)" }, { l: "Conditional", v: con, c: "var(--yellow)" }, { l: "Reject", v: rej, c: "var(--red)" }].map(item => (
                <div key={item.l} className="flex items-center gap10 mb8">
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: item.c, flexShrink: 0 }} />
                  <span style={{ fontSize: 12.5, flex: 1 }}>{item.l}</span>
                  <span style={{ fontFamily: "var(--mono)", fontWeight: 700, color: item.c }}>{item.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent */}
      <div className="card">
        <div className="card-hd"><span className="card-title">Recent Inspections (All Routes)</span></div>
        {allRecords.length === 0 ? <Empty icon="📊" title="No data yet" sub="Start QC inspections to see activity here" /> : (
          <div className="tbl-wrap">
            <table>
              <thead><tr>
                <th>QC ID</th><th>Route</th><th>Operator</th><th>Verdict</th><th>Date</th>
              </tr></thead>
              <tbody>
                {allRecords.slice(0,12).map(r => {
                  const ri = ROUTES.find(x => x.id === r.route);
                  return (
                    <tr key={r.id}>
                      <td><span className="id-chip">{r.id}</span></td>
                      <td><div className="flex items-center gap6"><span className="route-dot" style={{ background: ri?.color }} /><span style={{ fontSize: 12 }}>{ri?.label}</span></div></td>
                      <td style={{ fontSize: 12.5 }}>{r.operator}</td>
                      <td><span className={`badge ${verdictClass(r.verdict)}`}>{r.verdict}</span></td>
                      <td style={{ fontSize: 11, color: "var(--txt2)", fontFamily: "var(--mono)" }}>{new Date(r.timestamp).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser]           = useState(null);
  const [activeRoute, setActiveRoute] = useState("__dashboard__");
  const { toasts, push, remove }  = useToasts();

  if (!user) return (
    <>
      <style>{CSS}</style>
      <AuthPage onAuth={setUser} />
    </>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="shell">
        {/* Icon sidebar */}
        <div className="sidebar">
          <div className="sidebar-logo">⚙</div>
          <div className="sb-btn active" title="QC Floor">
            <span>🏭</span><span className="sb-tip">QC Floor</span>
          </div>
          <div className="sb-sep" />
          {ROUTES.map(r => (
            <div key={r.id} className={`sb-btn ${activeRoute === r.id ? "active" : ""}`} onClick={() => setActiveRoute(r.id)} title={r.label}>
              <span>{r.icon}</span>
              <span className="sb-tip">{r.label}</span>
            </div>
          ))}
          <div className="sb-sep" />
          <div className={`sb-btn ${activeRoute === "__dashboard__" ? "active" : ""}`} onClick={() => setActiveRoute("__dashboard__")} title="Dashboard">
            <span>📊</span><span className="sb-tip">Dashboard</span>
          </div>
          <div className="sb-av" title={`${user.name} — ${user.role}`} onClick={() => setUser(null)} style={{ width: 36, height: 36, fontSize: 11 }}>
            {user.av}
          </div>
        </div>

        {/* Main content column */}
        <div className="content">
          {/* Route tab bar */}
          <div className="route-tabs">
            <div className={`route-tab ${activeRoute === "__dashboard__" ? "active" : ""}`} onClick={() => setActiveRoute("__dashboard__")}>
              <span className="tab-icon">📊</span> Dashboard
            </div>
            {ROUTES.map(r => (
              <div key={r.id} className={`route-tab ${activeRoute === r.id ? "active" : ""}`} onClick={() => setActiveRoute(r.id)}>
                <span className="tab-icon">{r.icon}</span>
                {r.label}
                <span className="tab-abbr">{r.abbr}</span>
                <span className="tab-count">{STORE[r.id].length}</span>
              </div>
            ))}
            <div style={{ flex: 1 }} />
            <div style={{ display: "flex", alignItems: "center", paddingRight: 16, gap: 10 }}>
              <span className="coil-chip" style={{ fontSize: 10.5 }}>⊙ Min ±50cm</span>
              <div style={{ width: 30, height: 30, borderRadius: "50%", background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10.5, fontWeight: 700, fontFamily: "var(--mono)", cursor: "pointer" }} onClick={() => setUser(null)} title="Logout">
                {user.av}
              </div>
            </div>
          </div>

          {/* Page content */}
          {activeRoute === "__dashboard__" && <DashboardPage key="dashboard" />}
          {ROUTES.map(r => activeRoute === r.id && (
            <RoutePage key={r.id} routeInfo={r} user={user} toast={push} />
          ))}
        </div>
      </div>

      <Toast toasts={toasts} remove={remove} />
    </>
  );
}
