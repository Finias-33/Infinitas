// Runtime caches are private fields, so JSON saves contain active entities only.
export class Pool<T extends object> {
  #free: T[] = [];
  take(value: T): T {
    const old = this.#free.pop();
    return old ? Object.assign(old, value) : value;
  }
  compact(active: T[], keep: (item: T) => boolean) {
    let n = 0;
    for (const item of active) {
      if (keep(item)) active[n++] = item;
      else this.#free.push(item);
    }
    active.length = n;
  }
}
