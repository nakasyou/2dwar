* Zustand の slice は `interface` と `createInitialState(set, get)` を提供し、ルート側で `type GameState = A & B & ...` として合成する
* `set/get` の型は `StoreApi<T>['setState']` / `StoreApi<T>['getState']` を使うとズレにくい

