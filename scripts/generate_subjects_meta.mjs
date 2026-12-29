import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUBJECTS } from '../src/subjects/registry.js';
import { getMode } from '../src/core/judge.js';
import { PROBABILITY_MOTIFS } from '../src/core/probabilityMotifs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function extractCoachTags(subjectId, q) {
  const tags = [];
  const text = `${q.q || ''} ${q.ans || ''} ${q.key || ''}`;
  if (subjectId === 'english-iv' || subjectId === 'english-translation') {
    if (text.trim()) tags.push('hasText');
  } else if (subjectId === 'maogai') {
    if (/(?:哪一年|何时|年份|\b19\d{2}\b|\b20\d{2}\b|一九[二三四五六七八九]|二〇)/.test(text)) {
      tags.push('year');
    }
    if (
      /(?:会议|全会|一大|二大|三大|四大|五大|六大|七大|八大|九大|十大|十一大|十二大|十三大|十四大|十五大|十六大|十七大|十八大|十九大|二十大|遵义|瓦窑堡|洛川|六届六中)/.test(
        text
      )
    ) {
      tags.push('meeting');
    }
  } else if (subjectId === 'analog-electronics' || subjectId === 'analog-electronics-opto') {
    if (/(?:三极管|放大|饱和|截止|运放|二极管|静态工作点|MOS|BJT)/.test(text)) {
      tags.push('device');
    }
  } else if (subjectId === 'probability' || subjectId === 'probability-statistics') {
    if (/(?:分布|期望|方差|密度|概率|独立|条件)/.test(text)) {
      tags.push('probDist');
    }
  }
  return tags;
}

export function extractSubjectMetaEntry(subjectId, fullData) {
  const chapters = (fullData.chapters || []).map((c) => {
    const entry = {
      ch: c.ch,
      code: c.code || '',
      title: c.title || ''
    };
    if (Array.isArray(c.studySections) && c.studySections.length) {
      entry.studySections = c.studySections.map((sec) => ({ id: sec.id }));
    }
    return entry;
  });

  const questions = (fullData.questions || []).map((q) => {
    const entry = {
      id: q.id,
      ch: q.ch,
      t: q.t,
      mode: getMode(q)
    };
    if (q.paper) entry.paper = q.paper;
    if (Array.isArray(q.img) && q.img.length) entry.img = q.img;
    if (subjectId === 'probability') {
      const matchedMotifs = PROBABILITY_MOTIFS.filter((m) => m.match(q)).map((m) => m.id);
      entry.motifIds = matchedMotifs;
    }
    const coachTags = extractCoachTags(subjectId, q);
    if (coachTags.length) entry.coachTags = coachTags;
    return entry;
  });

  const cards = (fullData.cards || []).map((c) => {
    const entry = { id: c.id };
    if (c.ch != null) entry.ch = c.ch;
    if (c.cat) entry.cat = c.cat;
    return entry;
  });

  return {
    _isMetaOnly: true,
    id: fullData.id || subjectId,
    version: fullData.version || 1,
    chapters,
    questions,
    cards
  };
}

export function buildSubjectsMetaIndex(rootDir = DEFAULT_ROOT) {
  const subjects = {};
  let totalFullBytes = 0;

  for (const meta of SUBJECTS) {
    const relPath = String(meta.dataUrl || '').replace(/^\.\//, '');
    const fullPath = path.join(rootDir, 'public', relPath);
    if (!fs.existsSync(fullPath)) continue;
    const raw = fs.readFileSync(fullPath, 'utf8');
    totalFullBytes += Buffer.byteLength(raw, 'utf8');
    const parsed = JSON.parse(raw);
    subjects[meta.id] = extractSubjectMetaEntry(meta.id, parsed);
  }

  return {
    version: 1,
    subjectCount: Object.keys(subjects).length,
    totalFullBytes,
    subjects
  };
}

export function writeSubjectsMetaFile(rootDir = DEFAULT_ROOT) {
  const index = buildSubjectsMetaIndex(rootDir);
  if (index.subjectCount === 0) return { written: false, bytes: 0, subjectCount: 0 };

  const outPath = path.join(rootDir, 'public', 'data', 'subjects-meta.json');
  const nextText = JSON.stringify({
    version: index.version,
    subjects: index.subjects
  });

  let prevText = '';
  try {
    if (fs.existsSync(outPath)) {
      prevText = fs.readFileSync(outPath, 'utf8');
    }
  } catch {
    prevText = '';
  }

  const changed = prevText !== nextText;
  if (changed) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, nextText, 'utf8');
  }

  return {
    written: changed,
    outPath,
    bytes: Buffer.byteLength(nextText, 'utf8'),
    totalFullBytes: index.totalFullBytes,
    subjectCount: index.subjectCount
  };
}

const isCli =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const res = writeSubjectsMetaFile();
  const ratio = res.totalFullBytes ? ((res.bytes / res.totalFullBytes) * 100).toFixed(1) : '0.0';
  console.log(
    `subjects-meta.json ${res.written ? 'updated' : 'up-to-date'}: ${res.subjectCount} subjects, ${(res.bytes / 1024).toFixed(1)} KB (${ratio}% of ${(res.totalFullBytes / 1024).toFixed(1)} KB full banks)`
  );
}
