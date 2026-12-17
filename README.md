# こんだて日和

家にある食材と人数、好みから、主食・主菜・副菜・汁物の献立を3案提案する小さなWebアプリです。

## 起動方法

- Node.js 18.17以上
- OpenAI APIキー

```sh
cp .env.example .env
# .env を開いて OPENAI_API_KEY を設定（必要なら OPENAI_MODEL も指定）
npm start
```

ブラウザで `http://localhost:8080` を開きます。ポートは `PORT` 環境変数で変更できます。

## Renderへのデプロイ

リポジトリにはRender Blueprint設定（`render.yaml`）を含めています。GitHubリポジトリをRenderでBlueprintとして作成し、`OPENAI_API_KEY` にOpenAI APIキーを登録してください。起動コマンドは `npm start` です。

既存のWeb Serviceを使う場合は、Render Dashboardの **Settings → Build & Deploy → Start Command** を `npm start` に変更して再デプロイしてください。`node server.js` を使う構成にも対応する互換入口を用意しています。

APIキーはサーバー側で読み込み、ブラウザには渡しません。`.env` を使わない場合は、起動環境の `OPENAI_API_KEY` と、必要に応じて `OPENAI_MODEL`、`PORT` を設定してください。既定モデルは `gpt-6-luna`、ポートは `8080` です。

## 実装メモ

- フロントエンドとHTTPサーバーはNode.js標準機能で動作し、追加パッケージはありません。
- 献立案はOpenAI Chat Completions APIからJSON Schemaに沿った形式で取得します。
- 献立全体の材料を合算し、入力在庫を引いた不足分を買い物リストに表示します。
- 塩、砂糖、しょうゆ、みそ、油は買い物リストから除外します。
- APIキーが未設定の場合、献立生成時に設定方法を案内します。
