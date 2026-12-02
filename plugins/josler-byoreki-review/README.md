# josler-byoreki-review（プラグイン版）

日本内科学会 J-OSLER の病歴要約を『病歴要約 作成と評価の手引き』に準じて添削し、添削レポート（Markdown）と提出用の完成稿 Word（.docx）を作るプラグイン。Claude（claude.ai / デスクトップアプリ / Claude Code）と Codex（ChatGPT デスクトップアプリの Codex / Codex CLI）で使える。

中身はスキル `josler-byoreki-review` 1つ（`skills/josler-byoreki-review/`）。

## インストール

### Claude（claude.ai / デスクトップアプリ）

「カスタマイズ」→「プラグイン」→「追加」→「マーケットプレイスを追加」で `masa-med-ai/Agent-Skills` を入力し、一覧から `josler-byoreki-review` を追加する。プラグインの zip を「プラグインをアップロード」から入れてもよい。

### Claude Code

```
/plugin install josler-byoreki-review --marketplace masa-med-ai/Agent-Skills
```

または

```
/plugin marketplace add masa-med-ai/Agent-Skills
/plugin install josler-byoreki-review@masa-med-ai
```

### Codex

```
codex plugin marketplace add masa-med-ai/Agent-Skills
codex plugin add josler-byoreki-review@masa-med-ai
```

## 使い方

病歴要約の PDF / Word / テキスト / スクリーンショットを渡して「病歴要約を添削して」「二次評価に通る形にして」「文量を増やして」と依頼する。

- Word 出力には Node.js と `docx` パッケージを使う（`scripts/build_docx.js`）。
- 患者を特定できる情報（氏名・イニシャル・生年月日・ID・実在の施設名など）は、入力する前に取り除くこと。
- 出力は下書き。【要確認】の箇所をカルテで埋め、J-OSLER で PDF 出力して紙面を確認すること。

## ライセンス

`license: Proprietary`。日本内科学会の手引きに準拠した参照資料（`reference/tebiki.md`）を同梱するため、個人の学習・作成支援の範囲で使うこと。
