/**
 * SectorShinraBridge — v3.0 (Nano Banana 3 + 16 Reverse Pairs Directory)
 * Script ID: 1cqJPCsu1nbncpiqlS-f9AWEP1-Ed7cWJfL3bU_8LiPWix_RJUwYNrWKT
 *
 * Deployment notes (Termux / clasp):
 *   appsscript.json -> lowercase "webapp": { "executeAs": "USER_DEPLOYING", "access": "ANYONE_ANONYMOUS" }
 *   DO NOT pass -X POST with curl -sL on Apps Script /exec URLs; use -d without -X POST and --max-time 20.
 *
 * Required Script Properties (Project Settings -> Script Properties — NO hardcoded secrets):
 *   RELAY_TOKEN     : Shared secret required for all POST actions
 *   BLOG_ID         : Blogger v3 Blog ID (e.g. 4824898812612269692)
 *   GITHUB_TOKEN    : GitHub fine-grained/classic PAT for gh_repos / gh_runs / gh_dispatch
 *   GEMINI_API_KEY  : Optional Gemini API key for nb3_prompt generate:true live image calls
 *
 * Optional Script Properties:
 *   DIR_SHEET_ID    : Override Directory Sheet ID (default: 1eAiuaf0DlbhZWwxaZA0J57f9k0DyLd_CP7H0BVw8SIc)
 *   RELAY_DOC_ID    : Override Relay Log Google Doc ID
 *   RELAY_DOC_TITLE : Override Relay Log title (default: "SECTOR SHINRA HEADQUARTERS - Relay Log")
 *   GALBADIA_ID     : Drive folder ID for new Relay Log docs (default: 1gxhjIx1daBK1n2k7jZfYJto5fm3-VOJI)
 *   GITHUB_OWNER    : Default GitHub owner (default: FRIONEL-LOVELESS)
 *   GITHUB_REPO     : Default GitHub repo  (default: nexus-logistics-nashv)
 *   NB3_MODEL       : Optional Gemini image model override (default: nano-banana-3)
 */

const CFG = {
  VERSION: '3.0-nb3',
  SERVICE: 'SectorShinraBridge',
  DIR_SHEET_ID: '1eAiuaf0DlbhZWwxaZA0J57f9k0DyLd_CP7H0BVw8SIc',
  GALBADIA_FOLDER_ID: '1gxhjIx1daBK1n2k7jZfYJto5fm3-VOJI',
  RELAY_DOC_TITLE: 'SECTOR SHINRA HEADQUARTERS - Relay Log',
  RELAY_DOC_FALLBACK_TITLE: 'SECTOR SHINRA HEADQUARTERS Relay Log',
  TABS: {
    LIFE: 'Life_JSON_Directory',
    SPACE: 'Space_JSON_Directory',
    BRIDGE: 'SQL_Join_Bridge',
    SQL: 'SQL_Export_Scripts'
  },
  DEFAULT_GH_OWNER: 'FRIONEL-LOVELESS',
  DEFAULT_GH_REPO: 'nexus-logistics-nashv',
  DEFAULT_NB3_MODEL: 'nano-banana-3'
};

const READ_ONLY_ACTIONS = [
  'health',
  'ping',
  'dir_summary',
  'dir_list',
  'dir_get',
  'dir_pair',
  'dir_sql',
  'nb3_prompt'
];

const POST_ACTIONS = [
  'health',
  'ping',
  'relay',
  'blog_list',
  'blog_post',
  'gh_repos',
  'gh_runs',
  'gh_dispatch',
  'dir_summary',
  'dir_list',
  'dir_get',
  'dir_pair',
  'dir_sql',
  'nb3_prompt'
];

/* -------------------------------------------------------------------------- */
/* HTTP ENTRYPOINTS                                                           */
/* -------------------------------------------------------------------------- */

function doGet(e) {
  try {
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(params.action || 'health').trim().toLowerCase();

    if (action === 'health' || action === 'ping') {
      return jsonOut_(buildHealth_('GET'));
    }

    if (READ_ONLY_ACTIONS.indexOf(action) === -1) {
      return jsonOut_({
        ok: false,
        error: 'Action "' + action + '" is not permitted via GET. Use POST with RELAY_TOKEN for mutating or private actions.',
        allowed_get_actions: READ_ONLY_ACTIONS
      });
    }

    return jsonOut_(routeDirectoryAction_(action, params, false));
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    const payload = parsePostPayload_(e);
    const params = (e && e.parameter) ? e.parameter : {};
    const action = String(payload.action || params.action || 'health').trim().toLowerCase();

    if (action === 'health' || action === 'ping') {
      return jsonOut_(buildHealth_('POST'));
    }

    // Fail-closed auth check for all POST operational actions.
    const suppliedToken = String(payload.token || payload.relay_token || params.token || '');
    const auth = verifyRelayToken_(suppliedToken);
    if (!auth.ok) {
      return jsonOut_(auth);
    }

    if (READ_ONLY_ACTIONS.indexOf(action) !== -1) {
      return jsonOut_(routeDirectoryAction_(action, payload, true));
    }

    switch (action) {
      case 'relay':
        return jsonOut_(handleRelay_(payload));
      case 'blog_list':
        return jsonOut_(handleBlogList_(payload));
      case 'blog_post':
        return jsonOut_(handleBlogPost_(payload));
      case 'gh_repos':
        return jsonOut_(handleGhRepos_(payload));
      case 'gh_runs':
        return jsonOut_(handleGhRuns_(payload));
      case 'gh_dispatch':
        return jsonOut_(handleGhDispatch_(payload));
      default:
        return jsonOut_({
          ok: false,
          error: 'Unknown action: ' + action,
          allowed_post_actions: POST_ACTIONS
        });
    }
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/* -------------------------------------------------------------------------- */
/* CONFIG & AUTH HELPERS                                                      */
/* -------------------------------------------------------------------------- */

function getProp_(key, fallback) {
  const val = PropertiesService.getScriptProperties().getProperty(key);
  return (val !== null && val !== undefined && String(val).trim() !== '')
    ? String(val).trim()
    : (fallback !== undefined ? fallback : '');
}

function safeEqual_(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  if (s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i++) {
    diff |= (s1.charCodeAt(i) ^ s2.charCodeAt(i));
  }
  return diff === 0;
}

function verifyRelayToken_(supplied) {
  const expected = getProp_('RELAY_TOKEN', '');
  if (!expected) {
    return {
      ok: false,
      error: 'Server misconfigured: Script Property RELAY_TOKEN is not set.'
    };
  }
  if (!supplied || !safeEqual_(supplied, expected)) {
    return { ok: false, error: 'Unauthorized: invalid or missing RELAY_TOKEN.' };
  }
  return { ok: true };
}

function parsePostPayload_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    return (e && e.parameter) ? Object.assign({}, e.parameter) : {};
  }
  const raw = String(e.postData.contents).trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (_) {
    // Support application/x-www-form-urlencoded fallback.
    if (e.parameter && Object.keys(e.parameter).length > 0) {
      return Object.assign({}, e.parameter);
    }
    throw new Error('Invalid JSON payload in POST body.');
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function buildHealth_(method) {
  const sheetId = getProp_('DIR_SHEET_ID', CFG.DIR_SHEET_ID);
  return {
    ok: true,
    service: CFG.SERVICE,
    version: CFG.VERSION,
    method: method,
    timestamp: new Date().toISOString(),
    directory_sheet_id: sheetId,
    nb3_model: getProp_('NB3_MODEL', CFG.DEFAULT_NB3_MODEL),
    allowed_get_actions: READ_ONLY_ACTIONS,
    allowed_post_actions: POST_ACTIONS,
    config: {
      has_relay_token: Boolean(getProp_('RELAY_TOKEN', '')),
      has_blog_id: Boolean(getProp_('BLOG_ID', '')),
      has_github_token: Boolean(getProp_('GITHUB_TOKEN', '')),
      has_gemini_api_key: Boolean(getProp_('GEMINI_API_KEY', '')),
      github_default_repo: getProp_('GITHUB_OWNER', CFG.DEFAULT_GH_OWNER) + '/' + getProp_('GITHUB_REPO', CFG.DEFAULT_GH_REPO)
    }
  };
}

/* -------------------------------------------------------------------------- */
/* DIRECTORY SPREADSHEET BACKEND                                              */
/* -------------------------------------------------------------------------- */

function openDirectory_() {
  const id = getProp_('DIR_SHEET_ID', CFG.DIR_SHEET_ID);
  return SpreadsheetApp.openById(id);
}

function readSheetObjects_(ss, sheetName, headerRowIndex1Based) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return null;
  const values = sheet.getDataRange().getValues();
  const hIdx = (headerRowIndex1Based || 1) - 1;
  if (values.length <= hIdx) return [];

  const headers = values[hIdx].map(function(h) {
    return String(h || '').trim();
  });

  const rows = [];
  for (let i = hIdx + 1; i < values.length; i++) {
    const row = values[i];
    const hasAny = row.some(function(cell) {
      return cell !== null && cell !== undefined && String(cell).trim() !== '';
    });
    if (!hasAny) continue;

    const obj = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c] || ('col_' + (c + 1));
      obj[key] = row[c] === undefined || row[c] === null ? '' : row[c];
    }
    rows.push(obj);
  }
  return rows;
}

function findHeaderRowIndex_(ss, sheetName, markerCol) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return 1;
  const values = sheet.getDataRange().getValues();
  const target = String(markerCol || 'join_key').toLowerCase();
  for (let i = 0; i < Math.min(values.length, 10); i++) {
    for (let c = 0; c < values[i].length; c++) {
      if (String(values[i][c] || '').trim().toLowerCase() === target) {
        return i + 1;
      }
    }
  }
  return 1;
}

function normalizeDomainFilter_(domainRaw) {
  const d = String(domainRaw || '').trim().toLowerCase();
  if (!d || d === 'all' || d === 'both') return '';
  if (d === '.life' || d === 'life' || d === 'nexuslogistics.life') return 'nexuslogistics.life';
  if (d === '.space' || d === 'space' || d === 'nexuslogistics.space') return 'nexuslogistics.space';
  return d;
}

function loadAllAssets_(ss, domainFilter) {
  const norm = normalizeDomainFilter_(domainFilter);
  const out = [];

  if (!norm || norm === 'nexuslogistics.life') {
    const life = readSheetObjects_(ss, CFG.TABS.LIFE, 1) || [];
    for (let i = 0; i < life.length; i++) out.push(life[i]);
  }
  if (!norm || norm === 'nexuslogistics.space') {
    const space = readSheetObjects_(ss, CFG.TABS.SPACE, 1) || [];
    for (let i = 0; i < space.length; i++) out.push(space[i]);
  }
  return out;
}

function safeParseJson_(raw) {
  if (raw && typeof raw === 'object') return raw;
  const s = String(raw || '').trim();
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch (_) {
    return null;
  }
}

function routeDirectoryAction_(action, p, isPost) {
  const ss = openDirectory_();
  switch (action) {
    case 'dir_summary':
      return handleDirSummary_(ss);
    case 'dir_list':
      return handleDirList_(ss, p);
    case 'dir_get':
      return handleDirGet_(ss, p);
    case 'dir_pair':
      return handleDirPair_(ss, p);
    case 'dir_sql':
      return handleDirSql_(ss, p);
    case 'nb3_prompt':
      return handleNb3Prompt_(ss, p, isPost);
    default:
      return { ok: false, error: 'Unsupported directory action: ' + action };
  }
}

function handleDirSummary_(ss) {
  const sheets = ss.getSheets().map(function(s) {
    return {
      name: s.getName(),
      rows: s.getLastRow(),
      cols: s.getLastColumn()
    };
  });
  const life = readSheetObjects_(ss, CFG.TABS.LIFE, 1) || [];
  const space = readSheetObjects_(ss, CFG.TABS.SPACE, 1) || [];
  const sql = readSheetObjects_(ss, CFG.TABS.SQL, 1) || [];
  const hubsMap = {};
  life.concat(space).forEach(function(item) {
    if (item.hub) hubsMap[String(item.hub)] = true;
  });

  return {
    ok: true,
    action: 'dir_summary',
    spreadsheet_id: ss.getId(),
    spreadsheet_name: ss.getName(),
    tabs: sheets,
    counts: {
      life_assets: life.length,
      space_assets: space.length,
      total_assets: life.length + space.length,
      sql_scripts: sql.length
    },
    hubs: Object.keys(hubsMap).sort()
  };
}

function handleDirList_(ss, p) {
  const domainNorm = normalizeDomainFilter_(p.domain);
  const hubFilter = String(p.hub || '').trim().toLowerCase();
  const dirFilter = String(p.direction || '').trim().toUpperCase();
  const groupFilter = String(p.pair_group || '').trim();

  let items = loadAllAssets_(ss, domainNorm);

  if (hubFilter) {
    items = items.filter(function(r) {
      return String(r.hub || '').toLowerCase().indexOf(hubFilter) !== -1;
    });
  }
  if (dirFilter) {
    items = items.filter(function(r) {
      return String(r.direction || '').trim().toUpperCase() === dirFilter;
    });
  }
  if (groupFilter) {
    items = items.filter(function(r) {
      return String(r.pair_group).replace(/\.0$/, '') === groupFilter.replace(/\.0$/, '');
    });
  }

  return {
    ok: true,
    action: 'dir_list',
    filters: {
      domain: domainNorm || 'all',
      hub: p.hub || null,
      direction: dirFilter || null,
      pair_group: groupFilter || null
    },
    count: items.length,
    items: items
  };
}

function handleDirGet_(ss, p) {
  const target = String(p.asset_id || p.join_key || p.key || p.id || '').trim().toUpperCase();
  if (!target) {
    return { ok: false, error: 'Missing required parameter: asset_id or join_key (or key).' };
  }
  const domainNorm = normalizeDomainFilter_(p.domain);
  const all = loadAllAssets_(ss, domainNorm);

  const matches = all.filter(function(r) {
    return String(r.asset_id || '').trim().toUpperCase() === target ||
      String(r.join_key || '').trim().toUpperCase() === target;
  });

  if (matches.length === 0) {
    return { ok: false, action: 'dir_get', key: target, error: 'Asset or join_key not found.' };
  }

  return {
    ok: true,
    action: 'dir_get',
    query: target,
    domain: domainNorm || 'all',
    count: matches.length,
    primary: matches[0],
    items: matches
  };
}

function handleDirPair_(ss, p) {
  const rawKey = String(p.key || p.join_key || p.asset_id || p.reverse_pair_key || p.id || '').trim().toUpperCase();
  const groupParam = String(p.pair_group || '').trim();
  if (!rawKey && !groupParam) {
    return { ok: false, error: 'Missing required parameter: key (or join_key / asset_id / pair_group).' };
  }

  const domainNorm = normalizeDomainFilter_(p.domain);
  const all = loadAllAssets_(ss, domainNorm);

  let seed = null;
  if (rawKey) {
    seed = all.find(function(r) {
      return String(r.asset_id || '').trim().toUpperCase() === rawKey ||
        String(r.join_key || '').trim().toUpperCase() === rawKey ||
        String(r.reverse_pair_key || '').trim().toUpperCase() === rawKey;
    });
  }

  let pairGroup = groupParam ? groupParam.replace(/\.0$/, '') : '';
  let joinKeys = [];
  if (seed) {
    const jk = String(seed.join_key || '').trim().toUpperCase();
    const rk = String(seed.reverse_pair_key || '').trim().toUpperCase();
    joinKeys = [jk, rk].filter(Boolean);
    if (!pairGroup && seed.pair_group !== '') {
      pairGroup = String(seed.pair_group).replace(/\.0$/, '');
    }
  }

  const pairItems = all.filter(function(r) {
    const rjk = String(r.join_key || '').trim().toUpperCase();
    const rg = String(r.pair_group || '').replace(/\.0$/, '');
    if (joinKeys.length > 0) return joinKeys.indexOf(rjk) !== -1;
    if (pairGroup) return rg === pairGroup;
    return false;
  });

  if (pairItems.length === 0) {
    return { ok: false, action: 'dir_pair', query: rawKey || groupParam, error: 'No matching pair found.' };
  }

  const forward = pairItems.filter(function(r) {
    return String(r.direction || '').trim().toUpperCase() === 'FORWARD';
  });
  const reverse = pairItems.filter(function(r) {
    return String(r.direction || '').trim().toUpperCase() === 'REVERSE';
  });

  // Also attach matching bridge rows if SQL_Join_Bridge exists.
  const bridgeHeaderRow = findHeaderRowIndex_(ss, CFG.TABS.BRIDGE, 'join_key');
  const bridgeAll = readSheetObjects_(ss, CFG.TABS.BRIDGE, bridgeHeaderRow) || [];
  const bridgeMatches = bridgeAll.filter(function(b) {
    const bjk = String(b.join_key || '').trim().toUpperCase();
    const bg = String(b.pair_group || '').replace(/\.0$/, '');
    if (joinKeys.length > 0) return joinKeys.indexOf(bjk) !== -1;
    if (pairGroup) return bg === pairGroup;
    return false;
  });

  return {
    ok: true,
    action: 'dir_pair',
    query: rawKey || ('pair_group:' + pairGroup),
    domain: domainNorm || 'all',
    pair_group: pairGroup ? Number(pairGroup) : null,
    keys: joinKeys,
    forward: forward,
    reverse: reverse,
    bridge: bridgeMatches
  };
}

function handleDirSql_(ss, p) {
  const dialectFilter = String(p.dialect || '').trim().toUpperCase();
  const typeFilter = String(p.script_type || p.type || '').trim().toUpperCase();
  const includeBridge = String(p.include_bridge || p.bridge || '').toLowerCase() === 'true' || p.include_bridge === true;

  const scripts = readSheetObjects_(ss, CFG.TABS.SQL, 1);
  if (scripts === null) {
    return { ok: false, action: 'dir_sql', error: 'Tab "' + CFG.TABS.SQL + '" not found.' };
  }

  let filtered = scripts;
  if (dialectFilter) {
    filtered = filtered.filter(function(s) {
      return String(s.dialect || '').trim().toUpperCase() === dialectFilter;
    });
  }
  if (typeFilter) {
    filtered = filtered.filter(function(s) {
      return String(s.script_type || '').trim().toUpperCase() === typeFilter;
    });
  }

  const res = {
    ok: true,
    action: 'dir_sql',
    filters: {
      dialect: dialectFilter || 'ALL',
      script_type: typeFilter || 'ALL'
    },
    count: filtered.length,
    scripts: filtered
  };

  if (includeBridge) {
    const bHeader = findHeaderRowIndex_(ss, CFG.TABS.BRIDGE, 'join_key');
    res.bridge_rows = readSheetObjects_(ss, CFG.TABS.BRIDGE, bHeader) || [];
  }
  return res;
}

function handleNb3Prompt_(ss, p, isPost) {
  const target = String(p.asset_id || p.join_key || p.key || p.id || '').trim().toUpperCase();
  const domainNorm = normalizeDomainFilter_(p.domain);
  const wantPair = String(p.pair || '').toLowerCase() === 'true' || p.pair === true;
  const wantGenerate = isPost && (String(p.generate || '').toLowerCase() === 'true' || p.generate === true);

  let items = loadAllAssets_(ss, domainNorm);

  if (target) {
    if (wantPair) {
      const pairRes = handleDirPair_(ss, p);
      if (!pairRes.ok) return pairRes;
      items = (pairRes.forward || []).concat(pairRes.reverse || []);
    } else {
      items = items.filter(function(r) {
        return String(r.asset_id || '').trim().toUpperCase() === target ||
          String(r.join_key || '').trim().toUpperCase() === target;
      });
    }
  } else if (p.hub) {
    const hf = String(p.hub).trim().toLowerCase();
    items = items.filter(function(r) {
      return String(r.hub || '').toLowerCase().indexOf(hf) !== -1;
    });
  } else if (p.direction) {
    const df = String(p.direction).trim().toUpperCase();
    items = items.filter(function(r) {
      return String(r.direction || '').trim().toUpperCase() === df;
    });
  }

  if (items.length === 0) {
    return { ok: false, action: 'nb3_prompt', query: target || 'all', error: 'No matching assets found for nb3_prompt.' };
  }

  const modelName = getProp_('NB3_MODEL', CFG.DEFAULT_NB3_MODEL);
  const hasGeminiKey = Boolean(getProp_('GEMINI_API_KEY', ''));

  const prompts = items.map(function(r) {
    const parsed = safeParseJson_(r.json_prompt);
    return {
      asset_id: r.asset_id,
      join_key: r.join_key,
      reverse_pair_key: r.reverse_pair_key,
      domain: r.domain,
      hub: r.hub,
      direction: r.direction,
      title: r.title,
      aspect_ratio: r.aspect_ratio,
      alt_text: r.alt_text,
      drive_url: r.drive_url,
      github_pages_url: r.github_pages_url,
      model: (parsed && parsed.model) ? parsed.model : modelName,
      json_prompt: parsed || r.json_prompt,
      raw_json_prompt: String(r.json_prompt || '')
    };
  });

  const out = {
    ok: true,
    action: 'nb3_prompt',
    model: modelName,
    count: prompts.length,
    prompts: prompts,
    gemini_configured: hasGeminiKey,
    gemini_note: hasGeminiKey
      ? 'GEMINI_API_KEY is configured in Script Properties. Pass generate:true via authenticated POST (single asset_id) to invoke Gemini image generation.'
      : 'GEMINI_API_KEY is not set in Script Properties; returning ready-to-use nano-banana-3 json_prompt payload only.'
  };

  if (wantGenerate) {
    if (!hasGeminiKey) {
      out.generation = {
        ok: false,
        error: 'GEMINI_API_KEY is not configured in Script Properties.'
      };
    } else if (prompts.length !== 1) {
      out.generation = {
        ok: false,
        error: 'Live generation requires exactly 1 matched asset_id (received ' + prompts.length + '). Pass asset_id and domain.'
      };
    } else {
      out.generation = invokeGeminiNb3_(prompts[0], modelName);
    }
  }

  return out;
}

function invokeGeminiNb3_(promptItem, modelName) {
  const apiKey = getProp_('GEMINI_API_KEY', '');
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(modelName) + ':generateContent?key=' + encodeURIComponent(apiKey);

  const reqBody = {
    contents: [{
      role: 'user',
      parts: [{ text: JSON.stringify(promptItem.json_prompt) }]
    }],
    generationConfig: {
      responseModalities: ['IMAGE', 'TEXT']
    }
  };

  const resp = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(reqBody),
    muteHttpExceptions: true
  });

  const code = resp.getResponseCode();
  const body = resp.getContentText();
  const parsed = safeParseJson_(body);

  return {
    ok: code >= 200 && code < 300,
    http_status: code,
    model: modelName,
    asset_id: promptItem.asset_id,
    response: parsed || body.slice(0, 1000)
  };
}

/* -------------------------------------------------------------------------- */
/* EXISTING SECTOR SHINRA BRIDGE ACTIONS (PRESERVED)                          */
/* -------------------------------------------------------------------------- */

function getOrCreateRelayDoc_() {
  const explicitDocId = getProp_('RELAY_DOC_ID', '');
  if (explicitDocId) {
    return DocumentApp.openById(explicitDocId);
  }

  const title = getProp_('RELAY_DOC_TITLE', CFG.RELAY_DOC_TITLE);
  const folderId = getProp_('GALBADIA_ID', CFG.GALBADIA_FOLDER_ID);
  const folder = DriveApp.getFolderById(folderId);

  let files = folder.getFilesByName(title);
  if (files.hasNext()) return DocumentApp.openById(files.next().getId());

  // Fallback check for prior Relay Log title without hyphen.
  files = folder.getFilesByName(CFG.RELAY_DOC_FALLBACK_TITLE);
  if (files.hasNext()) return DocumentApp.openById(files.next().getId());

  const doc = DocumentApp.create(title);
  DriveApp.getFileById(doc.getId()).moveTo(folder);
  const b = doc.getBody();
  b.appendParagraph('SECTOR SHINRA HEADQUARTERS — Relay Log').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  doc.saveAndClose();
  return DocumentApp.openById(doc.getId());
}

function handleRelay_(p) {
  const title = String(p.title || 'Relay Note');
  const text = String(p.markdown || p.note || p.body || p.message || '');
  const ts = String(p.timestamp || new Date().toISOString());

  if (!text) {
    return { ok: false, action: 'relay', error: 'Missing relay content (markdown / note / body).' };
  }

  const doc = getOrCreateRelayDoc_();
  const body = doc.getBody();
  body.appendHorizontalRule();
  body.appendParagraph('[' + ts + '] ' + title).setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph(text);
  doc.saveAndClose();

  return {
    ok: true,
    action: 'relay',
    timestamp: ts,
    title: title,
    doc_id: doc.getId(),
    doc_url: doc.getUrl()
  };
}

function handleBlogList_(p) {
  const blogId = String(p.blog_id || getProp_('BLOG_ID', '')).trim();
  if (!blogId) {
    return { ok: false, action: 'blog_list', error: 'Script Property BLOG_ID is not set.' };
  }
  const maxResults = Math.min(Math.max(Number(p.max_results || 10), 1), 50);
  const url = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(blogId) +
    '/posts?maxResults=' + maxResults + '&fetchBodies=false';

  const resp = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });

  const code = resp.getResponseCode();
  const data = safeParseJson_(resp.getContentText());
  if (code < 200 || code >= 300) {
    return { ok: false, action: 'blog_list', http_status: code, error: data || resp.getContentText() };
  }

  return {
    ok: true,
    action: 'blog_list',
    blog_id: blogId,
    count: (data && data.items) ? data.items.length : 0,
    items: (data && data.items) ? data.items.map(function(post) {
      return {
        id: post.id,
        title: post.title,
        url: post.url,
        published: post.published,
        updated: post.updated,
        labels: post.labels || []
      };
    }) : []
  };
}

function handleBlogPost_(p) {
  const blogId = String(p.blog_id || getProp_('BLOG_ID', '')).trim();
  if (!blogId) {
    return { ok: false, action: 'blog_post', error: 'Script Property BLOG_ID is not set.' };
  }
  const title = String(p.title || '').trim();
  const content = String(p.content || p.html || '').trim();
  if (!title || !content) {
    return { ok: false, action: 'blog_post', error: 'Missing required fields: title and content.' };
  }

  // Default to draft unless explicitly asked to publish.
  const isDraft = (p.publish === true || p.isDraft === false) ? false : true;
  const url = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(blogId) +
    '/posts/?isDraft=' + (isDraft ? 'true' : 'false');

  const body = {
    kind: 'blogger#post',
    blog: { id: blogId },
    title: title,
    content: content
  };
  if (Array.isArray(p.labels) && p.labels.length > 0) {
    body.labels = p.labels;
  }

  const resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });

  const code = resp.getResponseCode();
  const data = safeParseJson_(resp.getContentText());
  if (code < 200 || code >= 300) {
    return { ok: false, action: 'blog_post', http_status: code, error: data || resp.getContentText() };
  }

  return {
    ok: true,
    action: 'blog_post',
    blog_id: blogId,
    is_draft: isDraft,
    post_id: data.id,
    title: data.title,
    url: data.url
  };
}

function ghHeaders_() {
  const token = getProp_('GITHUB_TOKEN', '');
  if (!token) throw new Error('Script Property GITHUB_TOKEN is not set.');
  return {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'SectorShinraBridge/' + CFG.VERSION
  };
}

function handleGhRepos_(p) {
  const perPage = Math.min(Math.max(Number(p.per_page || 25), 1), 100);
  const url = 'https://api.github.com/user/repos?sort=updated&per_page=' + perPage;
  const resp = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: ghHeaders_(),
    muteHttpExceptions: true
  });
  const code = resp.getResponseCode();
  const data = safeParseJson_(resp.getContentText());
  if (code < 200 || code >= 300) {
    return { ok: false, action: 'gh_repos', http_status: code, error: data || resp.getContentText() };
  }
  return {
    ok: true,
    action: 'gh_repos',
    count: Array.isArray(data) ? data.length : 0,
    repos: Array.isArray(data) ? data.map(function(r) {
      return {
        full_name: r.full_name,
        private: r.private,
        default_branch: r.default_branch,
        updated_at: r.updated_at,
        html_url: r.html_url
      };
    }) : []
  };
}

function handleGhRuns_(p) {
  const owner = String(p.owner || getProp_('GITHUB_OWNER', CFG.DEFAULT_GH_OWNER)).trim();
  const repo = String(p.repo || getProp_('GITHUB_REPO', CFG.DEFAULT_GH_REPO)).trim();
  const perPage = Math.min(Math.max(Number(p.per_page || 10), 1), 50);
  const url = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' +
    encodeURIComponent(repo) + '/actions/runs?per_page=' + perPage;

  const resp = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: ghHeaders_(),
    muteHttpExceptions: true
  });
  const code = resp.getResponseCode();
  const data = safeParseJson_(resp.getContentText());
  if (code < 200 || code >= 300) {
    return { ok: false, action: 'gh_runs', http_status: code, error: data || resp.getContentText() };
  }
  const runs = (data && Array.isArray(data.workflow_runs)) ? data.workflow_runs : [];
  return {
    ok: true,
    action: 'gh_runs',
    repo: owner + '/' + repo,
    count: runs.length,
    runs: runs.map(function(run) {
      return {
        id: run.id,
        name: run.name,
        status: run.status,
        conclusion: run.conclusion,
        head_branch: run.head_branch,
        created_at: run.created_at,
        html_url: run.html_url
      };
    })
  };
}

function handleGhDispatch_(p) {
  const owner = String(p.owner || getProp_('GITHUB_OWNER', CFG.DEFAULT_GH_OWNER)).trim();
  const repo = String(p.repo || getProp_('GITHUB_REPO', CFG.DEFAULT_GH_REPO)).trim();
  const workflowId = String(p.workflow_id || p.workflow || '').trim();
  const ref = String(p.ref || 'main').trim();
  const inputs = (p.inputs && typeof p.inputs === 'object') ? p.inputs : {};

  if (!workflowId) {
    return { ok: false, action: 'gh_dispatch', error: 'Missing required field: workflow_id (e.g. build.yml).' };
  }

  const url = 'https://api.github.com/repos/' + encodeURIComponent(owner) + '/' +
    encodeURIComponent(repo) + '/actions/workflows/' + encodeURIComponent(workflowId) + '/dispatches';

  const resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: ghHeaders_(),
    payload: JSON.stringify({ ref: ref, inputs: inputs }),
    muteHttpExceptions: true
  });

  const code = resp.getResponseCode();
  if (code !== 204 && (code < 200 || code >= 300)) {
    return {
      ok: false,
      action: 'gh_dispatch',
      http_status: code,
      error: safeParseJson_(resp.getContentText()) || resp.getContentText()
    };
  }

  return {
    ok: true,
    action: 'gh_dispatch',
    repo: owner + '/' + repo,
    workflow_id: workflowId,
    ref: ref,
    http_status: code
  };
}
