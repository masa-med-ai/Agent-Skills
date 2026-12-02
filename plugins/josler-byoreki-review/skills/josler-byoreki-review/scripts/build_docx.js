#!/usr/bin/env node
/*
 * build_docx.js — J-OSLER 病歴要約 完成稿(Markdown) → Word(.docx) 変換
 *
 * 使い方:
 *   npm install docx        # 未導入時のみ（変換を実行するディレクトリで）
 *   node build_docx.js input.md output.docx
 *
 * 解釈する Markdown サブセット:
 *   # タイトル            -> 中央寄せ太字タイトル
 *   ## 見出し / ## 【項目】 -> セクション見出し(太字)
 *   ### 小見出し           -> 小見出し(太字)
 *   - 箇条書き             -> 段落(先頭に・)
 *   通常行                 -> 本文段落(両端揃え)
 *   **強調**               -> 太字
 *   [表示](URL)            -> ハイパーリンク
 *   【要確認：…】/〔…要確認…〕 -> 赤太字(差替え箇所)
 *   ---                    -> 無視
 */
const fs = require("fs");
const path = require("path");

const [, , inPath, outPathArg] = process.argv;
if (!inPath) {
  console.error("Usage: node build_docx.js input.md [output.docx]");
  process.exit(1);
}
const outPath = outPathArg || inPath.replace(/\.md$/i, "") + ".docx";

// docx を input と同ディレクトリ or カレントから解決
let docx;
try { docx = require("docx"); }
catch (e) {
  try { docx = require(path.resolve(process.cwd(), "node_modules/docx")); }
  catch (e2) { console.error("docx が見つかりません。作業ディレクトリで `npm install docx` を実行してください。"); process.exit(1); }
}
const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, AlignmentType } = docx;

const FONT = "Yu Gothic";
const RED = "C00000";
const REVIEW_RE = /(【要確認[^】]*】|〔[^〕]*要確認[^〕]*〕)/;

// 1行のインライン(**bold**, [link](url), 【要確認】)を TextRun 配列に変換
function inline(text, base = {}) {
  const size = base.size || 21;
  const out = [];
  // まず [text](url) を分割
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let idx = 0, m;
  const pushPlain = (s) => { if (s) out.push(...styleRuns(s, base, size)); };
  while ((m = linkRe.exec(text)) !== null) {
    pushPlain(text.slice(idx, m.index));
    out.push(new ExternalHyperlink({
      link: m[2],
      children: [new TextRun({ text: m[1], style: "Hyperlink", font: FONT, size })],
    }));
    idx = m.index + m[0].length;
  }
  pushPlain(text.slice(idx));
  return out;
}

// **bold** と 【要確認】ハイライトを反映
function styleRuns(text, base, size) {
  const runs = [];
  // **bold** を分割
  const boldRe = /\*\*([^*]+)\*\*/g;
  let idx = 0, m;
  const segs = [];
  while ((m = boldRe.exec(text)) !== null) {
    if (m.index > idx) segs.push({ t: text.slice(idx, m.index), bold: false });
    segs.push({ t: m[1], bold: true });
    idx = m.index + m[0].length;
  }
  if (idx < text.length) segs.push({ t: text.slice(idx), bold: false });
  // 各セグメントを 要確認 で再分割
  for (const seg of segs) {
    let parts = seg.t.split(REVIEW_RE);
    for (const p of parts) {
      if (!p) continue;
      const isReview = REVIEW_RE.test(p);
      runs.push(new TextRun({
        text: p, font: FONT, size,
        bold: seg.bold || isReview || !!base.bold,
        color: isReview ? RED : base.color,
      }));
    }
  }
  return runs;
}

const src = fs.readFileSync(inPath, "utf8").replace(/\r\n/g, "\n").split("\n");
const children = [];
let titleDone = false;

for (let raw of src) {
  const line = raw.replace(/\s+$/,"");
  if (line.trim() === "" ) { continue; }
  if (line.trim() === "---") { continue; }

  let m;
  if ((m = line.match(/^#\s+(.*)/)) && !titleDone) {
    children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 },
      children: inline(m[1], { size: 24, bold: true }) }));
    titleDone = true;
  } else if ((m = line.match(/^#\s+(.*)/))) {
    children.push(new Paragraph({ spacing: { before: 160, after: 100 },
      children: inline(m[1], { size: 24, bold: true }) }));
  } else if ((m = line.match(/^##\s+(.*)/))) {
    children.push(new Paragraph({ spacing: { before: 140, after: 70 },
      children: inline(m[1], { size: 22, bold: true }) }));
  } else if ((m = line.match(/^###\s+(.*)/))) {
    children.push(new Paragraph({ spacing: { before: 100, after: 50 },
      children: inline(m[1], { size: 21, bold: true }) }));
  } else if ((m = line.match(/^[-*]\s+(.*)/))) {
    children.push(new Paragraph({ spacing: { after: 40 }, indent: { left: 360, hanging: 200 },
      children: [new TextRun({ text: "・", font: FONT, size: 21 }), ...inline(m[1])] }));
  } else {
    children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 100, line: 288 },
      children: inline(line) }));
  }
}

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 21 } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  console.log("wrote " + outPath);
}).catch((e) => { console.error(e); process.exit(1); });
