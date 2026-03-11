* `tick/` は TickSlice の実装詳細（人口更新・移動・戦闘など）を機能ごとに分割して置く
* ここは pure/副作用なしの関数を中心にし、Zustand の `set/get` は `tickSlice.ts` 側に寄せる

