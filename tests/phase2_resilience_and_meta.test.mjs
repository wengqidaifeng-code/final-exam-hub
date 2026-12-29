import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function createLocalStorageMock() {
  const store = new Map();
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(String(k), String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
    key(i) {
      return [...store.keys()][i] ?? null;
    },
    get length() {
      return store.size;
    }
  };
}

function createIndexedDbMock() {
  const stores = new Map(); // storeName -> Map<key, record>

  const factory = {
    stores,
    open(_name, _version) {
      const req = {
        result: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null
      };
      queueMicrotask(() => {
        const db = {
          objectStoreNames: {
            contains(n) {
              return stores.has(n);
            }
          },
          createObjectStore(n) {
            if (!stores.has(n)) stores.set(n, new Map());
          },
          transaction(storeName, _mode) {
            if (!stores.has(storeName)) stores.set(storeName, new Map());
            const map = stores.get(storeName);
            const tx = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              objectStore() {
                return {
                  put(rec) {
                    map.set(rec.key, { ...rec });
                  },
                  delete(key) {
                    map.delete(key);
                  },
                  getAll() {
                    const getReq = { result: null, onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      getReq.result = [...map.values()].map((r) => ({ ...r }));
                      getReq.onsuccess?.();
                    });
                    return getReq;
                  }
                };
              }
            };
            queueMicrotask(() => {
              tx.oncomplete?.();
            });
            return tx;
          },
          close() {}
        };
        req.result = db;
        req.onupgradeneeded?.();
        req.onsuccess?.();
      });
      return req;
    }
  };
  return factory;
}

test('Phase 2 Local Resilience: IndexedDB mirrors core user data, recovers wiped/corrupted localStorage, and never overwrites intact newer entries', async () => {
  const {
    isMirrorWorthyKey,
    mirrorAllLocalStorageToIdb,
    mirrorEntriesToIdb,
    restoreFromIdbMirrorIfNeeded
  } = await import('../src/core/idbBackup.js');

  assert.equal(isMirrorWorthyKey('maogai-2023-final-v1'), true);
  assert.equal(isMirrorWorthyKey('feh-cloud-sync-v1'), true);
  assert.equal(isMirrorWorthyKey('feh-study-groups-v1'), true);
  assert.equal(isMirrorWorthyKey('feh-wiki-draft-v1:maogai'), true);
  assert.equal(isMirrorWorthyKey('feh-group-cache-v1:room-1'), false);
  assert.equal(isMirrorWorthyKey('feh-comments-cache-v1'), false);
  assert.equal(isMirrorWorthyKey('feh-presence-cid-v1'), false);

  const ls = createLocalStorageMock();
  const idb = createIndexedDbMock();

  ls.setItem('maogai-2023-final-v1', JSON.stringify({ stats: { q1: { tries: 2, errors: 0 } } }));
  ls.setItem('feh-study-groups-v1', JSON.stringify([{ roomId: 'r1', memberToken: 'tok-1234567890123456' }]));
  ls.setItem('feh-cloud-sync-v1', JSON.stringify({ enabled: true, passphrase: 'FEH-ABCD-EFGH-JKLM', revision: 4 }));
  ls.setItem('feh-last-college-v1', 'ai-low-altitude');
  ls.setItem('feh-group-cache-v1:r1', JSON.stringify({ room: { id: 'r1' }, messages: [] }));

  const mirrorRes = await mirrorAllLocalStorageToIdb({ idbFactory: idb, storage: ls });
  assert.equal(mirrorRes.ok, true);
  assert.equal(mirrorRes.written, 4, 'Should mirror only the 4 core keys and exclude ephemeral SWR cache');

  // Simulate Safari ITP / WebView wiping localStorage completely
  ls.clear();
  assert.equal(ls.length, 0);

  const recoverRes = await restoreFromIdbMirrorIfNeeded({ idbFactory: idb, storage: ls });
  assert.equal(recoverRes.restored, true);
  assert.equal(recoverRes.count, 4);
  assert.equal(ls.getItem('feh-last-college-v1'), 'ai-low-altitude');
  assert.equal(JSON.parse(ls.getItem('maogai-2023-final-v1')).stats.q1.tries, 2);
  assert.equal(JSON.parse(ls.getItem('feh-cloud-sync-v1')).passphrase, 'FEH-ABCD-EFGH-JKLM');

  // Intact newer localStorage entry must NOT be overwritten; corrupted JSON entry MUST be healed
  ls.setItem('maogai-2023-final-v1', JSON.stringify({ stats: { q1: { tries: 9, errors: 0 } } }));
  ls.setItem('feh-study-groups-v1', '{broken-json');

  const healRes = await restoreFromIdbMirrorIfNeeded({ idbFactory: idb, storage: ls });
  assert.equal(healRes.restored, true);
  assert.deepEqual(healRes.keys, ['feh-study-groups-v1']);
  assert.equal(JSON.parse(ls.getItem('maogai-2023-final-v1')).stats.q1.tries, 9, 'Intact newer progress must stay untouched');
  assert.equal(JSON.parse(ls.getItem('feh-study-groups-v1'))[0].roomId, 'r1', 'Corrupted JSON should heal from mirror');

  // Deletion propagates cleanly to mirror
  const delRes = await mirrorEntriesToIdb([{ key: 'feh-last-college-v1', removed: true }], { idbFactory: idb });
  assert.equal(delRes.ok, true);
  assert.equal(delRes.deleted, 1);
  ls.removeItem('feh-last-college-v1');
  const afterDel = await restoreFromIdbMirrorIfNeeded({ idbFactory: idb, storage: ls });
  assert.equal(afterDel.restored, false);
  assert.equal(ls.getItem('feh-last-college-v1'), null);
});

test('Phase 2 Lightweight Index: subjects-meta.json stays compact and matches full banks on mode, probability motifs, knowledge map & planner', async () => {
  const { writeSubjectsMetaFile } = await import('../scripts/generate_subjects_meta.mjs');
  const { SUBJECTS } = await import('../src/subjects/registry.js');
  const { getMode } = await import('../src/core/judge.js');
  const { analyzeProbabilityMotifs } = await import('../src/core/probabilityMotifs.js');
  const { buildKnowledgeMap } = await import('../src/core/mistakeAnalysis.js');

  const genRes = writeSubjectsMetaFile(process.cwd());
  assert.equal(genRes.subjectCount, SUBJECTS.length, 'Meta index must include every registered subject');
  assert.ok(
    genRes.bytes < genRes.totalFullBytes * 0.1,
    `subjects-meta.json (${genRes.bytes} B) must be < 10% of full subject banks (${genRes.totalFullBytes} B)`
  );

  const metaJson = JSON.parse(fs.readFileSync(path.resolve('public/data/subjects-meta.json'), 'utf8'));
  assert.equal(Object.keys(metaJson.subjects).length, SUBJECTS.length);

  // Verify exact mode parity on maogai and probability
  for (const sid of ['maogai', 'probability', 'analog-electronics']) {
    const full = JSON.parse(fs.readFileSync(path.resolve(`public/data/subjects/${sid}.json`), 'utf8'));
    const lite = metaJson.subjects[sid];
    assert.equal(lite._isMetaOnly, true);
    assert.equal(lite.questions.length, full.questions.length);
    assert.equal(lite.chapters.length, full.chapters.length);
    for (let i = 0; i < full.questions.length; i++) {
      assert.equal(getMode(lite.questions[i]), getMode(full.questions[i]), `mode mismatch on ${sid}:${full.questions[i].id}`);
    }
  }

  // Verify probability motif matching parity between lightweight index and full probability.json
  const probFull = JSON.parse(fs.readFileSync(path.resolve('public/data/subjects/probability.json'), 'utf8'));
  const probLite = metaJson.subjects.probability;
  const fullAnalysis = analyzeProbabilityMotifs(probFull.questions);
  const liteAnalysis = analyzeProbabilityMotifs(probLite.questions);
  assert.deepEqual(liteAnalysis.officialPapers, fullAnalysis.officialPapers);
  assert.deepEqual(liteAnalysis.academicYears, fullAnalysis.academicYears);
  for (let i = 0; i < fullAnalysis.motifs.length; i++) {
    assert.deepEqual(
      liteAnalysis.motifs[i].items.map((x) => x.id),
      fullAnalysis.motifs[i].items.map((x) => x.id),
      `Motif ${fullAnalysis.motifs[i].id} items must match identically on subjects-meta.json`
    );
  }

  // Verify knowledge map builds cleanly from lightweight index alone
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createLocalStorageMock();
  try {
    const nodes = buildKnowledgeMap(metaJson.subjects, { subjectId: 'all' });
    assert.ok(nodes.length > 40, `Expected rich knowledge nodes from lightweight index, got ${nodes.length}`);
  } finally {
    globalThis.localStorage = prevLS;
  }
});

test('Phase 2 Backup Nudge & Unified Storage Writes: detects meaningful local progress and verifies user-facing modules use safeSetItem', async () => {
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = createLocalStorageMock();
  try {
    const { getLocalBackupProgressSummary } = await import('../src/core/cloudSync.js');
    const { saveSubjectDB, loadSubjectDB } = await import('../src/core/storage.js');

    // Fresh device -> no nudge
    let summary = getLocalBackupProgressSummary();
    assert.equal(summary.hasMeaningfulProgress, false);

    // 3 answered questions -> triggers gentle backup nudge
    const db = loadSubjectDB('maogai');
    db.stats.q1 = { tries: 1, errors: 0 };
    db.stats.q2 = { tries: 1, errors: 1 };
    db.stats.q3 = { tries: 2, errors: 0 };
    saveSubjectDB('maogai', db);

    summary = getLocalBackupProgressSummary();
    assert.equal(summary.answeredQuestions, 3);
    assert.equal(summary.hasMeaningfulProgress, true);

    // Reset progress and join 1 group -> also triggers gentle backup nudge
    globalThis.localStorage.clear();
    globalThis.localStorage.setItem(
      'feh-study-groups-v1',
      JSON.stringify([{ roomId: 'room-x', memberToken: 'tok-abc-1234567890' }])
    );
    summary = getLocalBackupProgressSummary();
    assert.equal(summary.joinedGroups, 1);
    assert.equal(summary.hasMeaningfulProgress, true);
  } finally {
    globalThis.localStorage = prevLS;
  }

  // Guard: user-state modules must write through safeSetItem rather than raw localStorage.setItem
  for (const rel of ['src/main.js', 'src/core/uiAssets.js', 'src/views/reportModal.js', 'src/views/wikiEditorModal.js']) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(src.includes('localStorage.setItem('), false, `${rel} should route persistent writes via safeSetItem()`);
  }
});
