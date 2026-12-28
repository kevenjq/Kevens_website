/* N-Queens, one queen per row. Each generator yields { cols, row, move } so the board can show every step. */
/* depth-first with backtracking: the method of the Python original (exhaustiveSearchDepthFirst.py), stopping at the first solution */
export function* depthFirst(n) {
  const cols = new Array(n).fill(-1);
  let tried = 0,
    backs = 0;
  const ok = (r, c) => {
    for (let p = 0; p < r; p++) if (cols[p] === c || Math.abs(cols[p] - c) === r - p) return false;
    return true;
  };
  function* dfs(r) {
    if (r === n) return true;
    for (let c = 0; c < n; c++) {
      tried++;
      if (!ok(r, c)) continue;
      cols[r] = c;
      yield { cols: [...cols], row: r, move: 'place', tried, backs };
      if (yield* dfs(r + 1)) return true;
      cols[r] = -1;
      backs++;
    }
    return false;
  }
  const found = yield* dfs(0);
  yield { cols: [...cols], done: true, found, tried, backs };
}
export const clashes = cols => {
  const out = [];
  for (let a = 0; a < cols.length; a++)
    for (let b = a + 1; b < cols.length; b++)
      if (cols[a] >= 0 && cols[b] >= 0 && (cols[a] === cols[b] || Math.abs(cols[a] - cols[b]) === b - a)) out.push([a, b]);
  return out;
};
/* steepest hill climbing: always the single move that removes most attacks; stuck means start again at random */
export function* hillClimb(n, rnd = Math.random) {
  let moves = 0,
    restarts = 0;
  const fresh = () => Array.from({ length: n }, () => Math.floor(rnd() * n));
  for (let cols = fresh(); ; cols = fresh()) {
    yield { cols: [...cols], move: 'start', moves, restarts, left: clashes(cols).length };
    for (;;) {
      const now = clashes(cols).length;
      if (!now) {
        yield { cols: [...cols], done: true, found: true, moves, restarts, left: 0 };
        return;
      }
      let best = now,
        pick = [];
      for (let r = 0; r < n; r++) {
        const was = cols[r];
        for (let c = 0; c < n; c++) {
          if (c === was) continue;
          cols[r] = c;
          const h = clashes(cols).length;
          if (h < best) {
            best = h;
            pick = [[r, c]];
          } else if (h === best && h < now) pick.push([r, c]);
        }
        cols[r] = was;
      }
      if (!pick.length) {
        restarts++;
        break;
      }
      const [r, c] = pick[Math.floor(rnd() * pick.length)];
      cols[r] = c;
      moves++;
      yield { cols: [...cols], row: r, move: 'slide', moves, restarts, left: best };
    }
  }
}
