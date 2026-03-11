* AGENTS.md について
  * 作業中に各ディレクトリに AGENTS.md を後のエージェントのために残すこと
  * 一時的な知識は書かないこと。つまりタスク固有の知識は書かないこと
  * いらなそうな知識は随時削除してよい
  * ユーザーが「今後○○して」と指示した場合、AGENTS.md にその旨を追記すること
* `bun fmt` を実行してコードを整形し、エラーを修正すること
* npm の代わりに Bun を使用すること
* 開発サーバーは起動済みであることを想定すること
* `bun typecheck` を実行して型エラーを修正すること
* 適宜機能単位でファイル分割すること。1ファイル 200 行超えたら要注意。
* ダイアログ/モーダルは Radix UI を使い、Portal で最前面に表示すること

## Notes
* PIXI の canvas を全画面にする場合は、`@pixi/react` の `<Application resizeTo={window} />` と `html/body/#root { height: 100%; overflow: hidden; }` を併用する
* パン/ズームは「ワールド用 Container を平行移動 + scale」で実装できる（ズーム中心をマウス位置に保つなら `pos = pos*factor + pointer*(1-factor)` の形で補正する）
* Zustand の状態は `slices/` に分割し、各 slice は `interface` と `createInitialState(set, get)` を提供、ルート側で `type GameState = SliceA & SliceB` として合成すると整理しやすい
* 年齢層の人口は「バケツ(例:0-10,10-20...)」ごとに整数で持ち、出生/加齢などの端数は buffer state で吸収する
* カメラ(ワールド)が動く場合のクリック判定は、`worldPos = (screenPos - world.position) / world.scale` のようにスクリーン→ワールド座標へ戻してから当たり判定する
