// Dentro il server, durante scripts/load.ts: a ogni SIGUSR2 scrive com'è andata dall'ultima volta (attese del filo principale, CPU, memoria).
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
let cpu = process.cpuUsage(), elu = performance.eventLoopUtilization(), at = performance.now(), n = 0;
process.on("SIGUSR2", () => {
  const c = process.cpuUsage(cpu), e = performance.eventLoopUtilization(elu), ms = performance.now() - at, r = (x) => Math.round(x * 10) / 10;
  writeFileSync(`${process.env.PROBE}.${n++}`, JSON.stringify({ busy: r(e.utilization * 100), cpu: r((c.user + c.system) / 10 / ms), p50: r(h.percentile(50) / 1e6), p95: r(h.percentile(95) / 1e6), p99: r(h.percentile(99) / 1e6), max: r(h.max / 1e6), rss: Math.round(process.memoryUsage().rss / 1048576) }));
  h.reset(), (cpu = process.cpuUsage()), (elu = performance.eventLoopUtilization()), (at = performance.now());
});
