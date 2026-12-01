import {
  monitorEventLoopDelay,
  performance,
} from 'node:perf_hooks';

export class Metrics {
  private histogram = monitorEventLoopDelay({
    resolution: 10,
  });

  private previousCpu = process.cpuUsage();
  private previousTime = performance.now();

  private previousElu =
    performance.eventLoopUtilization();

  constructor() {
    this.histogram.enable();
  }

  collect() {
    const now = performance.now();
    const elapsed = now - this.previousTime;

    const cpu = process.cpuUsage(this.previousCpu);
    const memory = process.memoryUsage();

    const currentElu =
      performance.eventLoopUtilization();

    const elu = performance.eventLoopUtilization(
      currentElu,
      this.previousElu,
    );

    const result = {
      cpuUsagePercent:
        ((cpu.user + cpu.system) / (elapsed * 1000)) * 100,

      rssMB: memory.rss / 1024 ** 2,
      heapUsedMB: memory.heapUsed / 1024 ** 2,

      eventLoopUtilizationPercent:
        elu.utilization * 100,

      eventLoopDelayMeanMs:
        this.histogram.mean / 1e6,

      eventLoopDelayP99Ms:
        this.histogram.percentile(99) / 1e6,

      eventLoopDelayMaxMs:
        this.histogram.max / 1e6,
    };

    this.previousCpu = process.cpuUsage();
    this.previousTime = now;
    this.previousElu = currentElu;

    this.histogram.reset();

    return result;
  }

  close() {
    this.histogram.disable();
  }
}
