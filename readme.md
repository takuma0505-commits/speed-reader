# GEMINI チャットシステム

## 概要

このプロジェクトは、GoogleのGemini APIを活用した、サイバーパンク風のUIを持つインタラクティブなWebチャットアプリケーションです。Viteをビルドツールとして使用し、フロントエンドは素のHTML、CSS、JavaScriptで構築されています。

![UI Image](images/gemini_model_comparison.png)

## 主な機能

-   **リアルタイムチャット**: ユーザーはメッセージを入力し、Geminiモデルからの応答をリアルタイムで受け取ることができます。
-   **会話履歴**: セッション中の会話が画面に表示されます。
-   **会話のクリア**: ボタン一つで現在の会話履歴を消去し、セッションをリセットできます。
-   **UIエフェクト**: AIからの応答を受け取ると、`canvas-confetti`を利用した紙吹雪のアニメーションが再生されます。
-   **レスポンシブ入力**: `Enter`キーでメッセージを送信し、`Shift + Enter`で改行が可能です。

## 使用技術

-   **フロントエンド**:
    -   HTML
    -   CSS
    -   JavaScript (ES Modules)
-   **AI**:
    -   `@google/genai`: Google Gemini APIとの連携用公式ライブラリ。
-   **ビルドツール**:
    -   [Vite](https://vitejs.dev/): 高速なフロントエンド開発環境を提供します。
-   **その他**:
    -   `canvas-confetti`: AIの応答時に表示される紙吹雪エフェクト。

## セットアップと実行方法

### 1. リポジトリのクローン

```bash
git clone <repository-url>
cd gemini-chat-system
```

### 2. 依存関係のインストール

プロジェクトのルートディレクトリで、npmを使用して必要なパッケージをインストールします。

```bash
npm install
```

### 3. 環境変数の設定

プロジェクトのルートに`.env`という名前のファイルを作成し、`.env.example`を参考にGemini APIキーを設定します。

```
VITE_GEMINI_API_KEY=YOUR_API_KEY
```

`YOUR_API_KEY`の部分を、ご自身のGoogle Gemini APIキーに置き換えてください。

### 4. 開発サーバーの起動

以下のコマンドでViteの開発サーバーを起動します。

```bash
npm run dev
```

サーバーが起動すると、ターミナルに表示されるローカルアドレス（例: `http://localhost:5173`）にブラウザでアクセスすると、アプリケーションが表示されます。

## ビルド

プロジェクトを本番環境向けにビルドするには、以下のコマンドを実行します。

```bash
npm run build
```

これにより、最適化された静的ファイルが`dist`ディレクトリ内に生成されます。

## ライセンス

このプロジェクトはMITライセンスの下で公開されています。
