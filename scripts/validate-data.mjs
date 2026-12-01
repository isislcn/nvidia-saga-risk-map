import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'data');
const errors = [];

const requiredFiles = [
  'meta','brief','timeline','stock-moves','network-sea','network-china','people','shells',
  'china-response','lenses','incentives','watch','method','quiz','precedents','ledger','glossary','sources'
];
const counts = {
  timeline: 42,
  'stock-moves': null,
  'network-sea': null,
  'network-china': null,
  lenses: 10,
  incentives: 8,
  watch: 7,
  quiz: 11,
  precedents: 6,
  ledger: 17,
  glossary: 19,
  sources: 52
};

function fail(message) {
  errors.push(message);
}

function load(name) {
  const file = path.join(dataDir, `${name}.json`);
  if (!fs.existsSync(file)) {
    fail(`Missing data file: data/${name}.json`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`Invalid JSON in data/${name}.json: ${error.message}`);
    return null;
  }
}

const data = Object.create(null);
for (const name of requiredFiles) data[name] = load(name);

for (const name of Object.keys(counts)) {
  const expected = counts[name];
  if (expected === null) continue;
  if (Array.isArray(data[name]) && data[name].length !== expected) {
    fail(`data/${name}.json: expected ${expected} items, found ${data[name].length}`);
  }
}

if (data['network-sea']?.nodes) {
  if (data['network-sea'].nodes.length !== 20) fail(`data/network-sea.json: expected 20 nodes, found ${data['network-sea'].nodes.length}`);
}
if (data['network-china']?.nodes) {
  if (data['network-china'].nodes.length !== 18) fail(`data/network-china.json: expected 18 nodes, found ${data['network-china'].nodes.length}`);
}
if (data['stock-moves']?.rows && data['stock-moves'].rows.length !== 7) {
  fail(`data/stock-moves.json: expected 7 rows, found ${data['stock-moves'].rows.length}`);
}
if (data['people']?.length !== 3) fail(`data/people.json: expected 3 items, found ${data.people?.length}`);
if (data['shells']?.length !== 7) fail(`data/shells.json: expected 7 items, found ${data.shells?.length}`);

function checkFields(items, name, fields) {
  if (!Array.isArray(items)) return;
  items.forEach((item, index) => {
    for (const field of fields) {
      if (!Object.prototype.hasOwnProperty.call(item, field)) {
        fail(`data/${name}.json: item ${index + 1} missing required field "${field}"`);
      }
    }
  });
}

checkFields(data.timeline, 'timeline', ['date','title','detail','lenses','status','period']);
checkFields(data.lenses, 'lenses', ['key','title','short','level','description','why','evidence','signal','question']);
checkFields(data.quiz, 'quiz', ['fact','answer','also','ask']);
checkFields(data.precedents, 'precedents', ['case','sortDate','what','pressure','lesson']);
checkFields(data.ledger, 'ledger', ['claim','status','basis']);
checkFields(data.glossary, 'glossary', ['term','definition']);
checkFields(data.sources, 'sources', ['title','url','type']);

if (Array.isArray(data.timeline)) {
  data.timeline.forEach((item, index) => {
    if (!['c','r','a','s'].includes(item.status)) fail(`data/timeline.json: item ${index + 1} has invalid status "${item.status}"`);
    if (![0,1,2].includes(item.period)) fail(`data/timeline.json: item ${index + 1} has invalid period "${item.period}"`);
  });
}

const lensKeys = new Set(Array.isArray(data.lenses) ? data.lenses.map(item => item.key) : []);
if (lensKeys.size !== 10) fail(`data/lenses.json: expected 10 unique lens keys, found ${lensKeys.size}`);

if (Array.isArray(data.lenses)) {
  data.lenses.forEach((item, index) => {
    if (!['high','medium'].includes(item.level)) fail(`data/lenses.json: item ${index + 1} has invalid level "${item.level}"`);
  });
}

if (Array.isArray(data.timeline)) {
  data.timeline.forEach((item, index) => {
    if (Array.isArray(item.lenses)) {
      item.lenses.forEach(key => {
        if (!lensKeys.has(key)) fail(`data/timeline.json: item ${index + 1} uses unknown lens "${key}"`);
      });
    }
  });
}

if (Array.isArray(data.quiz)) {
  data.quiz.forEach((item, index) => {
    if (!lensKeys.has(item.answer)) fail(`data/quiz.json: item ${index + 1} has unknown answer lens "${item.answer}"`);
    if (Array.isArray(item.also)) {
      item.also.forEach(key => {
        if (!lensKeys.has(key)) fail(`data/quiz.json: item ${index + 1} uses unknown related lens "${key}"`);
      });
    }
  });
}

for (const [name, network] of [['network-sea', data['network-sea']], ['network-china', data['network-china']]]) {
  if (!network) continue;
  const nodeIds = new Set((network.nodes || []).map(node => node.id));
  for (const node of network.nodes || []) {
    for (const field of ['id','label','short','kind','x','y','nx','ny','group','status','role','facts','why']) {
      if (!Object.prototype.hasOwnProperty.call(node, field)) fail(`data/${name}.json: node "${node.id || '?'}" missing "${field}"`);
    }
    if ('icon' in node && !['factory','office','person','gov'].includes(node.icon)) fail(`data/${name}.json: node "${node.id}" has invalid icon "${node.icon}"`);
    if (!['co','own','ppl','gov'].includes(node.group)) fail(`data/${name}.json: node "${node.id}" has invalid group "${node.group}"`);
    if (!['c','r','a'].includes(node.status)) fail(`data/${name}.json: node "${node.id}" has invalid status "${node.status}"`);
  }
  for (const edge of network.edges || []) {
    if (!Array.isArray(edge) || ![5, 6].includes(edge.length) || (edge.length === 6 && edge[5] !== 'ship')) {
      fail(`data/${name}.json: edge must be a five-item array, optionally with "ship" as a sixth item`);
      continue;
    }
    const [from, to, type, suspected, label] = edge;
    if (!nodeIds.has(from)) fail(`data/${name}.json: edge source "${from}" does not exist`);
    if (!nodeIds.has(to)) fail(`data/${name}.json: edge target "${to}" does not exist`);
    if (!['chips','own','ppl'].includes(type)) fail(`data/${name}.json: edge has invalid type "${type}"`);
    if (![0,1].includes(suspected)) fail(`data/${name}.json: edge "${label}" has invalid suspected value "${suspected}"`);
  }
  if (name === 'network-sea') {
    for (const route of network.route || []) {
      for (const id of route) {
        if (!nodeIds.has(id)) fail(`data/network-sea.json: route id "${id}" does not exist`);
      }
    }
  }
}

if (Array.isArray(data.sources)) {
  data.sources.forEach((source, index) => {
    if (typeof source.url !== 'string' || !source.url.startsWith('https://')) {
      fail(`data/sources.json: source ${index + 1} URL must start with https://`);
    }
  });
}

if (Array.isArray(data.precedents)) {
  for (let i = 1; i < data.precedents.length; i++) {
    if (data.precedents[i - 1].sortDate > data.precedents[i].sortDate) {
      fail('data/precedents.json: cases are not in ascending sortDate order');
      break;
    }
  }
}

if (data['stock-moves']?.rows) {
  data['stock-moves'].rows.forEach((row, index) => {
    if (typeof row.pct !== 'number') fail(`data/stock-moves.json: row ${index + 1} pct must be a number`);
    if (!['reported','est.'].includes(row.basis)) fail(`data/stock-moves.json: row ${index + 1} has invalid basis "${row.basis}"`);
  });
}

if (errors.length) {
  console.error(`Data validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

const summary = {
  timeline: data.timeline?.length,
  stockRows: data['stock-moves']?.rows?.length,
  networkSeaNodes: data['network-sea']?.nodes?.length,
  networkChinaNodes: data['network-china']?.nodes?.length,
  lenses: data.lenses?.length,
  incentives: data.incentives?.length,
  watch: data.watch?.length,
  quiz: data.quiz?.length,
  precedents: data.precedents?.length,
  ledger: data.ledger?.length,
  glossary: data.glossary?.length,
  sources: data.sources?.length,
  people: data.people?.length,
  shells: data.shells?.length
};
console.log('Data validation passed.');
console.log(JSON.stringify(summary, null, 2));
